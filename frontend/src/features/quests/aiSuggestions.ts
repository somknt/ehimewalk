// 「今週の健康ミッション」と「AIおすすめクエスト」を、AI（backend 経由の Bedrock）で作る。
// - 規則で作った提案（api.getWeeklyMission・api.getRecommendedQuest）を先に出し、AI の答えが来たら差し替える
// - AI の回数は AI 散策プランと同じ（1 人 1 日 5 回）。使いすぎないよう、この端末に保存して使い回す：
//   ミッションは週と方針ごとに 1 回、おすすめクエストは日と散策時間ごとに 1 回
// - AI を使えない・回数がない・失敗したときは、規則の提案のまま（エラーは出さない）
import { aiMissionClient, aiQuestClient, notifyAiQuestQuota, type AiQuest } from '../../api/aiQuestClient'
import { walkingBudgetMinutes } from '../../api/mockApi'
import type { QuestSuggestion, WeeklyMission } from '../../api/types'
import { getSpot, SPOTS } from '../../data/spots'
import { startOfWeek, toJstDateKey } from '../../domain/date'
import { browserStorage, type StorageLike } from '../ai/savedHistory'
import { isAiQuest } from './aiQuestHistory'

export const AI_SUGGESTIONS_KEY = 'ewq.aiSuggestions.v1'

interface Saved {
  mission?: { week: string; kind: string; message: string; advice: string; generatedBy: 'mock' | 'bedrock' }
  quest?: { date: string; minutes: number; quest: AiQuest }
}

function read(storage: StorageLike | null): Saved {
  try {
    const value: unknown = JSON.parse(storage?.getItem(AI_SUGGESTIONS_KEY) ?? '{}')
    return typeof value === 'object' && value !== null ? (value as Saved) : {}
  } catch {
    return {}
  }
}

/** 保存した AI のミッション・おすすめを消す（データの削除のとき） */
export function clearAiSuggestions(storage = browserStorage()): void {
  try {
    storage?.removeItem(AI_SUGGESTIONS_KEY)
  } catch {
    // 消せない環境では何もしない
  }
}

function write(storage: StorageLike | null, next: Saved) {
  try {
    storage?.setItem(AI_SUGGESTIONS_KEY, JSON.stringify(next))
  } catch {
    // 保存できなくても、この画面では AI の答えを出す
  }
}

/** 今週のミッションのひとことを AI に書かせる（目標の歩数は規則のまま）。使えなければ base のまま */
export async function withAiMission(base: WeeklyMission, storage = browserStorage(), today = toJstDateKey()): Promise<WeeklyMission> {
  const week = startOfWeek(today)
  const saved = read(storage).mission
  const merge = (m: { message: string; advice: string; generatedBy: 'mock' | 'bedrock' }): WeeklyMission => ({
    ...base,
    message: m.message,
    advice: m.advice,
    generatedBy: m.generatedBy,
  })
  // 文に数字は入らないので、同じ週・同じ方針なら、目標が少し変わっても使い回す
  if (
    saved &&
    saved.week === week &&
    saved.kind === base.kind &&
    typeof saved.message === 'string' &&
    typeof saved.advice === 'string' &&
    (saved.generatedBy === 'bedrock' || saved.generatedBy === 'mock')
  )
    return merge(saved)
  try {
    const { mission, remainingToday } = await aiMissionClient.generate({
      average7Days: Math.min(100_000, Math.max(0, Math.round(base.average7Days))),
      currentGoal: base.currentGoal,
    })
    notifyAiQuestQuota(remainingToday)
    // 方針が違うときは使わない（ブラウザとサーバーの規則は同じ。目標の歩数は、画面ではブラウザの値を出す）
    if (mission.kind !== base.kind) return base
    const next = { week, kind: mission.kind, message: mission.message, advice: mission.advice, generatedBy: mission.generatedBy }
    write(storage, { ...read(storage), mission: next })
    return merge(next)
  } catch {
    return base
  }
}

/** AI の提案を、おすすめクエストのカードの形にする */
export function toRecommended(quest: AiQuest, minutes: number): QuestSuggestion {
  return {
    questId: quest.questId,
    title: quest.title,
    summary: quest.spots.map((spot) => spot.name).join(' → '),
    reason: `${quest.description}（過去7日間の歩数から、${minutes}分以内のコースをAIが選びました）`,
    startLabel: quest.startLabel,
    spots: quest.spots.map((spot) => ({
      spotId: spot.spotId,
      name: spot.name,
      municipality: spot.municipality,
      rewardItemId: getSpot(spot.spotId)?.rewardItemId ?? null,
      intro: spot.description,
      legM: spot.legM,
    })),
    estimate:
      quest.spots.length > 1
        ? { basis: 'straight_line', distanceM: quest.route.distanceM, steps: quest.route.steps, minutes: quest.route.minutes }
        : null,
    mapsUrl: null,
    generatedBy: quest.generatedBy,
  }
}

/**
 * おすすめクエストを AI に作らせる（AI 散策プランと同じ API。条件は歩数から自動で決める）。
 * 出発は規則の提案と同じ（松山城）、ジャンルは歴史。使えなければ base のまま
 */
export async function withAiRecommended(
  base: QuestSuggestion,
  average7Days: number,
  storage = browserStorage(),
  today = toJstDateKey(),
): Promise<QuestSuggestion> {
  const minutes = walkingBudgetMinutes(average7Days) as 30 | 45 | 60
  const saved = read(storage).quest
  if (saved && saved.date === today && saved.minutes === minutes && isAiQuest(saved.quest)) return toRecommended(saved.quest, minutes)
  try {
    const result = await aiQuestClient.generate({ startSpotId: SPOTS[0].spotId, minutes, genre: 'history', maxDistanceM: null, load: 'normal' })
    notifyAiQuestQuota(result.remainingToday)
    if (result.status !== 'ok') return base
    write(storage, { ...read(storage), quest: { date: today, minutes, quest: result.quest } })
    return toRecommended(result.quest, minutes)
  } catch {
    return base
  }
}
