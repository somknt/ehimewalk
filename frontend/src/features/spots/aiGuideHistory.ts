// AI 観光ガイドの保存（この端末のブラウザに保存する。しくみは features/ai/savedHistory.ts と共通）。
// - 最近のガイド：新しい順に最大 10 件。同じスポットは 1 件（新しい答えで置き換える）
// - お気に入り：星マークで保存したもの。最大 20 件。外すまで消えない
// 保存したガイドは、AI の回数を使わずにいつでも見返せる
import type { AiGuide } from '../../api/aiQuestClient'
import { browserStorage, SavedHistory, type StorageLike } from '../ai/savedHistory'

export const AI_GUIDE_HISTORY_KEY = 'ewq.aiGuides.v1'
export const MAX_RECENT_GUIDES = 10
export const MAX_FAVORITE_GUIDES = 20

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'

export function isAiGuide(v: unknown): v is AiGuide {
  return (
    isObject(v) &&
    isString(v.spotId) &&
    isString(v.intro) &&
    isString(v.createdAt) &&
    (v.generatedBy === 'mock' || v.generatedBy === 'bedrock') &&
    (v.model === null || isString(v.model)) &&
    Array.isArray(v.sections) &&
    v.sections.every((s) => isObject(s) && isString(s.heading) && (s.body === null || isString(s.body))) &&
    Array.isArray(v.sources) &&
    v.sources.every((s) => isObject(s) && isString(s.label) && isString(s.url))
  )
}

export class AiGuideHistory extends SavedHistory<AiGuide> {
  constructor(storage: StorageLike | null) {
    // 同じスポットは 1 件だけ（最新の答え）
    super(storage, { key: AI_GUIDE_HISTORY_KEY, maxRecent: MAX_RECENT_GUIDES, maxFavorites: MAX_FAVORITE_GUIDES, isValid: isAiGuide, idOf: (g) => g.spotId })
  }

  /** このスポットの保存したガイド（お気に入りを優先） */
  find(spotId: string): AiGuide | undefined {
    const { favorites, recent } = this.getSnapshot()
    return favorites.find((g) => g.spotId === spotId) ?? recent.find((g) => g.spotId === spotId)
  }
}

export const aiGuideHistory = new AiGuideHistory(browserStorage())
