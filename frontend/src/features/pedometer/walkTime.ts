// 歩いていた時間の計測（この端末のセンサーで数えた歩数の分だけ）。
// 歩数を数えるたびに、前の 1 歩からの間隔が短ければ（MAX_STEP_GAP_MS 以内）歩き続けているとみなして時間に足す。
// 立ち止まった時間・アプリを閉じていた時間は足さない。日付（日本時間）ごとに、この端末だけに保存する
import { toJstDateKey } from '../../domain/date'
import type { MeasuredWalk } from '../../domain/health'

/** これより間があいたら、いったん立ち止まったとみなす */
export const MAX_STEP_GAP_MS = 2500
const KEY = 'ewq.walktime'
/** 保存しておく日数 */
const KEEP_DAYS = 40

type Days = Record<string, MeasuredWalk>

function readAll(): Days {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') as unknown
    if (!raw || typeof raw !== 'object') return {}
    const days: Days = {}
    for (const [date, value] of Object.entries(raw as Record<string, unknown>)) {
      const v = value as Partial<MeasuredWalk>
      if (typeof v?.steps === 'number' && typeof v.activeMs === 'number' && v.steps >= 0 && v.activeMs >= 0) days[date] = { steps: v.steps, activeMs: v.activeMs }
    }
    return days
  } catch {
    return {}
  }
}

function writeAll(days: Days) {
  const keep = Object.keys(days).sort().slice(-KEEP_DAYS)
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(Object.fromEntries(keep.map((d) => [d, days[d]]))))
  } catch {
    // 保存できなくても続ける
  }
}

class WalkTimeStore {
  private lastStepAt: number | null = null
  private pending: { date: string; steps: number; activeMs: number } | null = null
  private flushTimer: ReturnType<typeof setTimeout> | undefined

  /** 歩数を数えたとき（at：その時刻、ミリ秒） */
  record(steps: number, at: number = Date.now()) {
    if (!(steps > 0)) return
    const date = toJstDateKey(new Date(at))
    const gap = this.lastStepAt === null ? Number.POSITIVE_INFINITY : at - this.lastStepAt
    this.lastStepAt = at
    if (this.pending && this.pending.date !== date) this.flush()
    this.pending ??= { date, steps: 0, activeMs: 0 }
    this.pending.steps += steps
    if (gap > 0 && gap <= MAX_STEP_GAP_MS) this.pending.activeMs += gap
    // 1 歩ごとに書き込まないよう、少しまとめて保存する
    clearTimeout(this.flushTimer)
    this.flushTimer = setTimeout(() => this.flush(), 2000)
  }

  /** 計測を止めた・画面を離れたとき：次の 1 歩までの間は時間に足さない */
  pause() {
    this.lastStepAt = null
    this.flush()
  }

  /** その日（日本時間）の分。まだ保存していない分も含める */
  day(date: string = toJstDateKey()): MeasuredWalk {
    const saved = readAll()[date] ?? { steps: 0, activeMs: 0 }
    if (this.pending?.date !== date) return saved
    return { steps: saved.steps + this.pending.steps, activeMs: saved.activeMs + this.pending.activeMs }
  }

  clear() {
    clearTimeout(this.flushTimer)
    this.pending = null
    this.lastStepAt = null
    try {
      globalThis.localStorage?.removeItem(KEY)
    } catch {
      // 消せなくても続ける
    }
  }

  private flush() {
    clearTimeout(this.flushTimer)
    const p = this.pending
    if (!p) return
    this.pending = null
    const days = readAll()
    const before = days[p.date] ?? { steps: 0, activeMs: 0 }
    days[p.date] = { steps: before.steps + p.steps, activeMs: before.activeMs + p.activeMs }
    writeAll(days)
  }
}

export const walkTime = new WalkTimeStore()
