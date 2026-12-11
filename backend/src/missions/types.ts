// 今週の健康ミッション（AI がひとことを書く）の型。
// 目標の歩数はサーバーの規則（frontend/src/domain/mission.ts の proposeWeeklyGoal）で決め、AI には決めさせない
import type { MissionKind } from '../shared'

/** ブラウザから受け取る値（数字だけ。自由な文章は受け取らない） */
export interface MissionConditions {
  /** 過去 7 日間の平均歩数 */
  average7Days: number
  /** いまの 1 日の目標 */
  currentGoal: number
}

/** AI に渡す値 */
export interface AiMissionPrompt {
  kind: MissionKind
  targetSteps: number
  average7Days: number
  currentGoal: number
}

/** 画面に返すミッション */
export interface GeneratedMission {
  kind: MissionKind
  targetSteps: number
  average7Days: number
  /** ひとこと（数字は入れない。目標の歩数は画面が別に出す） */
  message: string
  /** 今週の歩き方のコツ（1 つ） */
  advice: string
  generatedBy: 'mock' | 'bedrock'
  model: string | null
  createdAt: string
}

export interface MissionResult {
  status: 'ok'
  mission: GeneratedMission
  /** 同じ状況の、少し前の回答を使い回した（回数は減らない） */
  cached: boolean
  remainingToday: number
  dailyLimit: number
}
