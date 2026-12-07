// Android アプリ（Capacitor）の歩数の取得元：ヘルスコネクト（Health Connect）。
// Android 14 以降は、歩数を読む許可をどれかのアプリに出すと、ヘルスコネクトがスマホのセンサーで一日中歩数を記録する。
// アプリを閉じていた間の歩数も、開いたときに日ごとの合計で読める（docs/android-app.md）。
// 許可がまだ・ヘルスコネクトが無いときは、Web 版と同じ端末のセンサー（アプリを開いている間だけ）に戻す。
// ※ Android の実機ではまだ試していない（2026-12-08 時点）
import { addDays, dateRange, toJstDateKey } from '../../domain/date'
import type { DailySteps, DateKey, StepSource } from '../../domain/types'
import { DeviceMotionStepProvider } from './deviceMotionStepProvider'
import type { StepDataProvider } from './types'

interface CapacitorGlobal {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
}

/** Android アプリの中で動いているか（Capacitor が window.Capacitor を入れる。Web 版では false） */
export function isAndroidApp(): boolean {
  const cap = (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor
  return cap?.isNativePlatform?.() === true && cap.getPlatform?.() === 'android'
}

/** プラグインは Android アプリのときだけ読み込む（Web 版の画面を大きくしない） */
async function health() {
  const { Health } = await import('@capgo/capacitor-health')
  return Health
}

export type HealthConnectState = 'unavailable' | 'needs_permission' | 'ready'

/** ヘルスコネクトが使えるか、歩数を読む許可があるか */
export async function getHealthConnectState(): Promise<HealthConnectState> {
  if (!isAndroidApp()) return 'unavailable'
  try {
    const h = await health()
    if (!(await h.isAvailable()).available) return 'unavailable'
    const status = await h.checkAuthorization({ read: ['steps'] })
    return status.readAuthorized.includes('steps') ? 'ready' : 'needs_permission'
  } catch {
    return 'unavailable'
  }
}

/** 歩数を読む許可を求める（ヘルスコネクトの許可の画面が開く）。許可されたら true */
export async function requestHealthConnectPermission(): Promise<boolean> {
  const h = await health()
  const status = await h.requestAuthorization({ read: ['steps'] })
  return status.readAuthorized.includes('steps')
}

/** 日本時間のその日の 0 時（ISO 8601） */
const jstMidnight = (date: DateKey) => `${date}T00:00:00+09:00`

export class HealthConnectStepProvider implements StepDataProvider {
  private readonly fallback: StepDataProvider
  private readonly now: () => Date
  /** 直前の getDailySteps でどちらから読んだか（supabaseApi は読んだあとに source を見る） */
  private lastSource: StepSource = 'device_motion'

  constructor(fallback: StepDataProvider = new DeviceMotionStepProvider(), now: () => Date = () => new Date()) {
    this.fallback = fallback
    this.now = now
  }

  get source(): StepSource {
    return this.lastSource
  }

  async isAvailable(): Promise<boolean> {
    return (await getHealthConnectState()) === 'ready' || (await this.fallback.isAvailable())
  }

  async getDailySteps(from: DateKey, to: DateKey): Promise<DailySteps[]> {
    if ((await getHealthConnectState()) !== 'ready') {
      this.lastSource = this.fallback.source
      return this.fallback.getDailySteps(from, to)
    }
    const today = toJstDateKey(this.now())
    const last = to < today ? to : today
    const h = await health()
    const { samples } = await h.queryAggregated({
      dataType: 'steps',
      startDate: jstMidnight(from),
      // 終わりは含まないので、最後の日の次の日の 0 時
      endDate: jstMidnight(addDays(last, 1)),
      bucket: 'day',
      aggregation: 'sum',
    })
    const byDate = new Map<DateKey, number>()
    for (const s of samples) {
      const date = toJstDateKey(new Date(s.startDate))
      const steps = Math.round(s.values.sum ?? s.value ?? 0)
      if (Number.isFinite(steps) && steps >= 0) byDate.set(date, Math.min(100_000, Math.max(byDate.get(date) ?? 0, steps)))
    }
    this.lastSource = 'health_connect'
    // 歩数の無い日は送らない（今日だけは 0 歩でも送る）
    return dateRange(from, last)
      .filter((date) => byDate.has(date) || date === today)
      .map((date) => ({ date, steps: byDate.get(date) ?? 0 }))
  }

  clear(): void {
    // ヘルスコネクトの記録は消さない（ほかのアプリのデータでもあるため）。端末のセンサーの歩数だけ消す
    this.fallback.clear?.()
  }
}
