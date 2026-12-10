// AI が提案した散策コースの保存（この端末のブラウザに保存する。しくみは features/ai/savedHistory.ts と共通）。
// - 最近の提案：新しい順に最大 5 件。それより古いものは消える
// - お気に入り：星マークで保存したもの。最大 10 件。外すまで消えない（最近の提案から消えても残る）
// 利用者の現在地の座標は保存しない（クエストには「現在地」という表示名しか含まれない）。
import type { AiQuest } from '../../api/aiQuestClient'
import { browserStorage, SavedHistory, type SavedHistoryState, type StorageLike } from '../ai/savedHistory'

export type { ToggleFavoriteResult } from '../ai/savedHistory'

export const AI_QUEST_HISTORY_KEY = 'ewq.aiQuests.v1'
export const MAX_RECENT_QUESTS = 5
export const MAX_FAVORITE_QUESTS = 10

export type AiQuestHistoryState = SavedHistoryState<AiQuest>

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** 保存データの形を確かめる（壊れたものは読み飛ばす） */
export function isAiQuest(v: unknown): v is AiQuest {
  if (!isObject(v)) return false
  const route = v.route
  return (
    isString(v.questId) &&
    isString(v.title) &&
    isString(v.description) &&
    isNumber(v.estimatedMinutes) &&
    isString(v.startLabel) &&
    isString(v.createdAt) &&
    (v.generatedBy === 'mock' || v.generatedBy === 'bedrock') &&
    (v.model === null || isString(v.model)) &&
    isObject(route) &&
    isNumber(route.distanceM) &&
    isNumber(route.minutes) &&
    isNumber(route.steps) &&
    Array.isArray(v.spots) &&
    v.spots.length > 0 &&
    v.spots.every(
      (s) => isObject(s) && isNumber(s.order) && isString(s.spotId) && isString(s.name) && isString(s.municipality) && isString(s.description) && isNumber(s.legM),
    )
  )
}

export class AiQuestHistory extends SavedHistory<AiQuest> {
  constructor(storage: StorageLike | null) {
    super(storage, { key: AI_QUEST_HISTORY_KEY, maxRecent: MAX_RECENT_QUESTS, maxFavorites: MAX_FAVORITE_QUESTS, isValid: isAiQuest, idOf: (q) => q.questId })
  }
}

/** アプリ全体で 1 つの保存先 */
export const aiQuestHistory = new AiQuestHistory(browserStorage())
