// 設定から、AI の呼び出し口・回数管理・HTTP の処理を組み立てる（ローカルサーバー・Vercel・テストで共通）。
import { isBedrockConfigured, type ServerConfig } from './config'
import { createHandler } from './http/handler'
import { GuideService } from './guides/service'
import { MissionService } from './missions/service'
import {
  FileQuotaStore,
  MemoryQuotaStore,
  QuotaManager,
  StoreQuotaCounter,
  type QuotaCounter,
  type QuotaLike,
  type QuotaStore,
} from './limits/quota'
import { toJstDateKey } from './shared'
import { log, registerSecret } from './log'
import { ApiKeyTransport, BedrockQuestProvider, type ConverseTransport, type FetchLike } from './quests/providers/bedrock'
import { MockQuestProvider } from './quests/providers/mock'
import type { AiQuestProvider } from './quests/providers/types'
import { QuestService } from './quests/service'

export interface AppOptions {
  config: ServerConfig
  /** 回数を数える場所。省略時は設定に応じてファイルかメモリ */
  quotaCounter?: QuotaCounter
  /** 回数の管理そのものを差し替える（Supabase で数えるとき） */
  quota?: QuotaLike
  quotaStore?: QuotaStore
  /** AI 観光ガイドの回数を数える場所・回数の管理（省略時はクエストと別のファイルかメモリ） */
  guideQuotaCounter?: QuotaCounter
  guideQuota?: QuotaLike
  provider?: AiQuestProvider
  /** Bedrock への送信の方法。省略時は API キー（ローカル開発） */
  transport?: ConverseTransport
  fetchImpl?: FetchLike
  now?: () => Date
  mockDelayMs?: number
}

export function createApp(options: AppOptions) {
  const { config } = options
  // API キーを、ログで伏せ字にする対象として登録する
  registerSecret(config.bedrock.apiKey)

  const provider =
    options.provider ??
    (config.provider === 'bedrock'
      ? new BedrockQuestProvider(config, options.transport ?? new ApiKeyTransport(config, options.fetchImpl))
      : new MockQuestProvider({ delayMs: options.mockDelayMs }))

  if (config.provider === 'bedrock' && !isBedrockConfigured(config)) {
    // キーの値は出さず、未設定であることだけを知らせる
    log.warn('bedrock_credentials_missing', { message: 'Bedrock の認証情報が未設定です。AI の提案は作れません。' })
  }

  const quotaCounter =
    options.quotaCounter ??
    new StoreQuotaCounter(options.quotaStore ?? (config.quotaFile ? new FileQuotaStore(config.quotaFile) : new MemoryQuotaStore()))
  const now = options.now ?? (() => new Date())
  // AI 散策プランと健康ミッションは、同じ回数を使う（1 人 1 日 10 回の学校の指定を、ガイドと合わせて超えないため）
  const questQuota =
    options.quota ??
    new QuotaManager({
      counter: quotaCounter,
      userLimit: config.limits.userDailyLimit,
      globalLimit: config.limits.globalDailyLimit,
      today: () => toJstDateKey(now()),
    })
  const service = new QuestService({ config, provider, quotaCounter, quota: questQuota, now: options.now })
  const missionService = new MissionService({ config, provider, quota: questQuota, now: options.now })

  // AI 観光ガイドの回数は、クエストと別に数える（1 人の上限も、アプリ全体の上限も別）
  const guideQuota =
    options.guideQuota ??
    new QuotaManager({
      counter:
        options.guideQuotaCounter ??
        new StoreQuotaCounter(config.quotaFile ? new FileQuotaStore(guideQuotaFile(config.quotaFile)) : new MemoryQuotaStore()),
      userLimit: config.guideLimits.userDailyLimit,
      globalLimit: config.guideLimits.globalDailyLimit,
      today: () => toJstDateKey(now()),
    })
  const guideService = new GuideService({ config, provider, quota: guideQuota, now: options.now })
  return { service, guideService, missionService, handle: createHandler({ config, service, guideService, missionService }) }
}

/** ガイドの回数のファイル（クエストのファイルの隣。例：.data/ai-quota.json → .data/ai-quota.guide.json） */
export function guideQuotaFile(questFile: string): string {
  return questFile.endsWith('.json') ? `${questFile.slice(0, -5)}.guide.json` : `${questFile}.guide`
}
