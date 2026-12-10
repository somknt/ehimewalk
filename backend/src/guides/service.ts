// AI 観光ガイド。登録スポットの登録情報（情報源つき）だけを AI に渡し、旅行者向けの紹介文に書き直してもらう。
// 順番：スポットの確認 → キャッシュ（スポットごと・利用者に関係なく使い回す。回数は減らさない）→ 設定の確認 →
// 同時実行の枠 → 回数の予約（クエストとは別に数える）→ AI → 回答の検証（登録情報の無い見出しは書かせない）
import type { ServerConfig } from '../config'
import { TtlCache, cacheKey } from '../limits/cache'
import { ConcurrencyLimiter } from '../limits/concurrency'
import { hashIdentity, type QuotaLike } from '../limits/quota'
import { errorKind, log } from '../log'
import { ProviderError, type AiQuestProvider } from '../quests/providers/types'
import { QuestError } from '../quests/types'
import { getSpot, SPOT_DATA_VERSION, type TouristSpot } from '../shared'
import { validateAiGuide } from './parseGuide'
import { GUIDE_PROMPT_VERSION } from './prompt'
import { GUIDE_HEADINGS, type AiGuidePrompt, type GeneratedGuide, type GuideResult } from './types'

const SPOT_ID = /^[a-z0-9_]{1,64}$/

export interface GuideServiceDeps {
  config: ServerConfig
  provider: AiQuestProvider
  quota: QuotaLike
  now?: () => Date
}

/** 登録情報を、見出しごとの事実にする（無いものは null） */
export function guideFacts(spot: TouristSpot): AiGuidePrompt['facts'] {
  return {
    'どんなところ？': spot.description || null,
    歴史: spot.guide.history ?? null,
    '文化・見どころ': spot.guide.culture ?? null,
    特産品: spot.guide.specialties ?? null,
  }
}

export class GuideService {
  private readonly config: ServerConfig
  private readonly provider: AiQuestProvider
  private readonly quota: QuotaLike
  private readonly cache: TtlCache<GeneratedGuide>
  private readonly limiter: ConcurrencyLimiter
  private readonly now: () => Date

  constructor(deps: GuideServiceDeps) {
    this.config = deps.config
    this.provider = deps.provider
    this.quota = deps.quota
    this.now = deps.now ?? (() => new Date())
    this.cache = new TtlCache({ ttlMs: deps.config.guideLimits.cacheTtlMs, now: () => this.now().getTime() })
    this.limiter = new ConcurrencyLimiter(deps.config.limits.maxConcurrency)
  }

  async status(identity: string) {
    return {
      remainingToday: await this.quota.remaining(identity),
      dailyLimit: this.config.guideLimits.userDailyLimit,
      provider: this.provider.name,
      model: this.provider.model,
      configured: this.provider.isConfigured() && this.config.guideLimits.userDailyLimit > 0,
    }
  }

  async generate(spotId: unknown, identity: string): Promise<GuideResult> {
    const dailyLimit = this.config.guideLimits.userDailyLimit
    const spot = typeof spotId === 'string' && SPOT_ID.test(spotId) ? getSpot(spotId) : undefined
    if (!spot) throw new QuestError('invalid_input', 'スポットが見つかりません。')

    // 1. キャッシュ（同じスポットのガイドは、利用者に関係なく使い回す。回数は減らさない）
    const key = cacheKey({
      prompt: GUIDE_PROMPT_VERSION,
      spotData: SPOT_DATA_VERSION,
      provider: this.provider.name,
      model: this.provider.model,
      spotId: spot.spotId,
    })
    const cached = this.cache.get(key)
    if (cached) {
      log.info('ai_guide_cache_hit', { provider: this.provider.name })
      return { status: 'ok', guide: cached, cached: true, remainingToday: await this.quota.remaining(identity), dailyLimit }
    }

    // 2. 設定の確認
    if (!this.provider.isConfigured() || dailyLimit === 0) {
      throw new QuestError('ai_not_configured', 'AIの設定が完了していないため、ガイドを作れません。')
    }

    // 3. 同時実行の枠
    const releaseSlot = this.limiter.tryAcquire(hashIdentity(identity))
    if (!releaseSlot) {
      throw new QuestError('busy', 'ただいまガイドを作成中です。少し待ってから、もう一度お試しください。', await this.quota.remaining(identity))
    }
    try {
      // 4. 回数の予約（クエストとは別に数える）
      const reservation = await this.quota.reserve(identity)
      if (!reservation.ok) {
        if (reservation.reason === 'user_limit') {
          throw new QuestError('quota_exceeded', `今日のAI観光ガイドの回数（1日${dailyLimit}回）を使い切りました。また明日お試しください。`, 0)
        }
        throw new QuestError('service_limit', 'アプリ全体の今日のAI観光ガイドの上限に達しました。また明日お試しください。', reservation.remaining)
      }

      // 5. AI を呼ぶ（登録情報だけを渡す）
      const prompt: AiGuidePrompt = { name: spot.name, municipality: spot.municipality, tags: [...spot.tags], facts: guideFacts(spot) }
      const startedAt = Date.now()
      let raw: unknown
      let usage
      try {
        ;({ raw, usage } = await this.provider.generateGuide(prompt))
      } catch (error) {
        throw await this.toError(error, reservation.release, reservation.remaining)
      }

      // 6. 回答の検証（登録情報の無い見出しは null に戻す）
      let draft
      try {
        draft = validateAiGuide(raw, prompt)
      } catch (error) {
        log.warn('ai_guide_rejected', { reason: (error as { detail?: string }).detail ?? errorKind(error), provider: this.provider.name })
        throw new QuestError('ai_invalid_response', 'AIの回答を確認できませんでした。もう一度お試しください。', reservation.remaining)
      }

      // 周辺のスポットは AI に書かせず、登録スポットの名前だけを並べる（存在しない場所を出さない）
      const nearby = spot.nearbySpotIds.map((id) => getSpot(id)?.name).filter((name): name is string => Boolean(name))
      const guide: GeneratedGuide = {
        spotId: spot.spotId,
        intro: draft.intro,
        sections: [
          ...GUIDE_HEADINGS.map((heading) => ({ heading, body: draft.bodies[heading] })),
          { heading: '周辺のスポット', body: nearby.length > 0 ? `${nearby.join('、')}（登録スポット）` : null },
        ],
        sources: spot.sources.map((s) => ({ label: s.label, url: s.url })),
        generatedBy: this.provider.name,
        model: this.provider.model,
        createdAt: this.now().toISOString(),
      }
      this.cache.set(key, guide)
      await reservation.markUsed?.()
      log.info('ai_guide_generated', {
        provider: this.provider.name,
        model: this.provider.model,
        latencyMs: Date.now() - startedAt,
        inputTokens: usage?.inputTokens ?? null,
        outputTokens: usage?.outputTokens ?? null,
      })
      return { status: 'ok', guide, cached: false, remainingToday: reservation.remaining, dailyLimit }
    } finally {
      releaseSlot()
    }
  }

  /** AI 呼び出しの失敗を、画面に出せるエラーにする。請求されていない失敗では回数を戻す（クエストと同じ決まり） */
  private async toError(error: unknown, release: () => Promise<void>, remaining: number): Promise<QuestError> {
    if (error instanceof QuestError) return new QuestError(error.code, error.message, remaining)
    const kind = error instanceof ProviderError ? error.kind : 'network'
    log.warn('ai_guide_failed', { kind, httpStatus: error instanceof ProviderError ? error.httpStatus : null, provider: this.provider.name })
    switch (kind) {
      case 'not_configured':
        await release()
        return new QuestError('ai_not_configured', 'AIの設定が完了していないため、ガイドを作れません。')
      case 'throttled':
        await release()
        return new QuestError('ai_unavailable', 'AIが混み合っています。少し時間をおいてからお試しください。', remaining + 1)
      case 'rejected':
      case 'network':
        await release()
        return new QuestError('ai_unavailable', 'AIに接続できませんでした。時間をおいて、もう一度お試しください。', remaining + 1)
      case 'timeout':
        return new QuestError('ai_timeout', 'AIの応答に時間がかかったため、中止しました。もう一度お試しください。', remaining)
      case 'bad_response':
        return new QuestError('ai_invalid_response', 'AIの回答を確認できませんでした。もう一度お試しください。', remaining)
    }
  }
}
