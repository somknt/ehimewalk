// 今週の健康ミッション。目標の歩数はサーバーの規則で決め（AI に決めさせない）、AI にはひとことと歩き方のコツだけを書かせる。
// 順番：値の確認 → 目標を規則で決める → キャッシュ（同じ状況なら利用者に関係なく使い回す。回数は減らさない）→ 設定の確認 →
// 同時実行の枠 → 回数の予約（AI 散策プランと同じ回数を使う。1 日 10 回の学校の指定を超えないため）→ AI → 回答の検証
import type { ServerConfig } from '../config'
import { TtlCache, cacheKey } from '../limits/cache'
import { ConcurrencyLimiter } from '../limits/concurrency'
import { hashIdentity, type QuotaLike } from '../limits/quota'
import { errorKind, log } from '../log'
import { ProviderError, type AiQuestProvider } from '../quests/providers/types'
import { QuestError } from '../quests/types'
import { proposeWeeklyGoal } from '../shared'
import { validateAiMission, validateMissionRequest } from './parseMission'
import { MISSION_PROMPT_VERSION } from './prompt'
import type { AiMissionPrompt, GeneratedMission, MissionResult } from './types'

/** 同じ状況（方針と目標）のひとことを使い回す時間。文に数字を入れないので、長めでよい */
const MISSION_CACHE_TTL_MS = 6 * 60 * 60 * 1000

export interface MissionServiceDeps {
  config: ServerConfig
  provider: AiQuestProvider
  /** AI 散策プランと同じ回数の管理 */
  quota: QuotaLike
  now?: () => Date
}

export class MissionService {
  private readonly config: ServerConfig
  private readonly provider: AiQuestProvider
  private readonly quota: QuotaLike
  private readonly cache: TtlCache<GeneratedMission>
  private readonly limiter: ConcurrencyLimiter
  private readonly now: () => Date

  constructor(deps: MissionServiceDeps) {
    this.config = deps.config
    this.provider = deps.provider
    this.quota = deps.quota
    this.now = deps.now ?? (() => new Date())
    this.cache = new TtlCache({ ttlMs: MISSION_CACHE_TTL_MS, now: () => this.now().getTime() })
    this.limiter = new ConcurrencyLimiter(deps.config.limits.maxConcurrency)
  }

  async generate(body: unknown, identity: string): Promise<MissionResult> {
    const dailyLimit = this.config.limits.userDailyLimit
    const { average7Days, currentGoal } = validateMissionRequest(body)
    // 1. 目標は規則で決める（平均の +10%・最大 +1,000 歩まで）
    const proposal = proposeWeeklyGoal(average7Days)
    const prompt: AiMissionPrompt = { kind: proposal.kind, targetSteps: proposal.targetSteps, average7Days, currentGoal }

    // 2. キャッシュ（ひとことに数字は入らないので、方針と目標が同じなら使い回す）
    const key = cacheKey({
      prompt: MISSION_PROMPT_VERSION,
      provider: this.provider.name,
      model: this.provider.model,
      kind: prompt.kind,
      targetSteps: prompt.targetSteps,
    })
    const cached = this.cache.get(key)
    if (cached) {
      log.info('ai_mission_cache_hit', { provider: this.provider.name })
      return { status: 'ok', mission: { ...cached, average7Days }, cached: true, remainingToday: await this.quota.remaining(identity), dailyLimit }
    }

    // 3. 設定の確認
    if (!this.provider.isConfigured()) {
      throw new QuestError('ai_not_configured', 'AIの設定が完了していないため、ミッションを作れません。')
    }

    // 4. 同時実行の枠
    const releaseSlot = this.limiter.tryAcquire(hashIdentity(identity))
    if (!releaseSlot) {
      throw new QuestError('busy', 'ただいまミッションを作成中です。少し待ってから、もう一度お試しください。', await this.quota.remaining(identity))
    }
    try {
      // 5. 回数の予約（AI 散策プランと同じ回数）
      const reservation = await this.quota.reserve(identity)
      if (!reservation.ok) {
        if (reservation.reason === 'user_limit') {
          throw new QuestError('quota_exceeded', `今日のAIの回数（AI散策プランと合わせて1日${dailyLimit}回）を使い切りました。また明日お試しください。`, 0)
        }
        throw new QuestError('service_limit', 'アプリ全体の今日のAI利用回数の上限に達しました。また明日お試しください。', reservation.remaining)
      }

      // 6. AI を呼ぶ
      const startedAt = Date.now()
      let raw: unknown
      let usage
      try {
        ;({ raw, usage } = await this.provider.generateMission(prompt))
      } catch (error) {
        throw await this.toError(error, reservation.release, reservation.remaining)
      }

      // 7. 回答の検証（数字・書かせない話題があれば採用しない。回数は戻さない：AI は呼ばれている）
      let draft
      try {
        draft = validateAiMission(raw)
      } catch (error) {
        log.warn('ai_mission_rejected', { reason: (error as { detail?: string }).detail ?? errorKind(error), provider: this.provider.name })
        throw new QuestError('ai_invalid_response', 'AIの回答を確認できませんでした。もう一度お試しください。', reservation.remaining)
      }

      const mission: GeneratedMission = {
        kind: prompt.kind,
        targetSteps: prompt.targetSteps,
        average7Days,
        message: draft.message,
        advice: draft.advice,
        generatedBy: this.provider.name,
        model: this.provider.model,
        createdAt: this.now().toISOString(),
      }
      this.cache.set(key, mission)
      await reservation.markUsed?.()
      log.info('ai_mission_generated', {
        provider: this.provider.name,
        model: this.provider.model,
        latencyMs: Date.now() - startedAt,
        inputTokens: usage?.inputTokens ?? null,
        outputTokens: usage?.outputTokens ?? null,
      })
      return { status: 'ok', mission, cached: false, remainingToday: reservation.remaining, dailyLimit }
    } finally {
      releaseSlot()
    }
  }

  /** AI 呼び出しの失敗を、画面に出せるエラーにする。請求されていない失敗では回数を戻す（クエスト・ガイドと同じ決まり） */
  private async toError(error: unknown, release: () => Promise<void>, remaining: number): Promise<QuestError> {
    if (error instanceof QuestError) return new QuestError(error.code, error.message, remaining)
    const kind = error instanceof ProviderError ? error.kind : 'network'
    log.warn('ai_mission_failed', { kind, httpStatus: error instanceof ProviderError ? error.httpStatus : null, provider: this.provider.name })
    switch (kind) {
      case 'not_configured':
        await release()
        return new QuestError('ai_not_configured', 'AIの設定が完了していないため、ミッションを作れません。')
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
