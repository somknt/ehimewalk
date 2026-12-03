// 歩数記録の集計
import { addDays, dateRange, startOfMonth, startOfWeek } from './date'
import type { DailySteps, DateKey, StepRecord } from './types'

export const MIN_DAILY_GOAL = 1_000
export const MAX_DAILY_GOAL = 20_000
export const DEFAULT_DAILY_GOAL = 6_000

export interface StepSummary {
  today: DateKey
  todaySteps: number
  weekSteps: number
  monthSteps: number
  /** 古い順の 7 日分（記録が無い日は 0） */
  last7Days: DailySteps[]
  average7Days: number
  goal: number
  /** 0〜1 を超えることもある（表示側で上限をかける） */
  goalRate: number
}

function sumBetween(byDate: Map<DateKey, number>, from: DateKey, to: DateKey): number {
  let total = 0
  for (const [date, steps] of byDate) {
    if (date >= from && date <= to) total += steps
  }
  return total
}

export function summarizeSteps(records: StepRecord[], today: DateKey, goal: number): StepSummary {
  const byDate = new Map(records.map((r) => [r.date, r.steps]))
  const last7Days = dateRange(addDays(today, -6), today).map((date) => ({
    date,
    steps: byDate.get(date) ?? 0,
  }))
  const todaySteps = byDate.get(today) ?? 0
  return {
    today,
    todaySteps,
    weekSteps: sumBetween(byDate, startOfWeek(today), today),
    monthSteps: sumBetween(byDate, startOfMonth(today), today),
    last7Days,
    average7Days: Math.round(last7Days.reduce((sum, d) => sum + d.steps, 0) / last7Days.length),
    goal,
    goalRate: goal > 0 ? todaySteps / goal : 0,
  }
}

/** from〜to（両端を含む）の毎日の歩数。記録が無い日は 0 */
export function dailyStepSeries(records: StepRecord[], from: DateKey, to: DateKey): DailySteps[] {
  const byDate = new Map(records.map((r) => [r.date, r.steps]))
  return dateRange(from, to).map((date) => ({ date, steps: byDate.get(date) ?? 0 }))
}

/** today を含む月から months か月さかのぼった月の 1 日 */
export function monthStartBefore(today: DateKey, months: number): DateKey {
  const [y, m] = today.split('-').map(Number)
  const index = y * 12 + (m - 1) - months
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}-01`
}

export interface MonthlySteps {
  /** YYYY-MM */
  month: string
  steps: number
  /** その月で数えた日数（今月は今日まで） */
  days: number
}

/** 今月を含む直近 months か月の、月ごとの合計（古い順） */
export function monthlyStepTotals(records: StepRecord[], today: DateKey, months: number): MonthlySteps[] {
  const byDate = new Map(records.map((r) => [r.date, r.steps]))
  const result: MonthlySteps[] = []
  for (let back = months - 1; back >= 0; back--) {
    const from = monthStartBefore(today, back)
    // 月の終わり：次の月の 1 日の前の日（今月は今日まで）
    const to = back === 0 ? today : addDays(monthStartBefore(today, back - 1), -1)
    result.push({ month: from.slice(0, 7), steps: sumBetween(byDate, from, to), days: dateRange(from, to).length })
  }
  return result
}

export function clampDailyGoal(goal: number): number {
  if (!Number.isFinite(goal)) return DEFAULT_DAILY_GOAL
  return Math.min(MAX_DAILY_GOAL, Math.max(MIN_DAILY_GOAL, Math.round(goal / 100) * 100))
}
