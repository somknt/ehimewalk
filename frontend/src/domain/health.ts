// 移動距離・歩いた時間・消費カロリーの計算。画面では必ず「目安」であることと、計算の前提を併記する。
// - 距離：歩数 × 歩幅（からだの情報で設定。なければ 70cm）
// - 時間：センサーで数えた歩数は、歩いていた時間を実際に測る（features/pedometer/walkTime.ts）。
//         測れない歩数（デモ操作・別の端末など）は、時速 4km で歩いたものとして足す
// - カロリー：METs × 体重(kg) × 時間(h) × 1.05。METs は歩く速さから決める（測れない分は時速 4km の 3.0）

export const DEFAULT_STRIDE_M = 0.7
export const DEFAULT_WEIGHT_KG = 60
/** 身長から歩幅を出すときの係数（歩幅 ≒ 身長 × 0.45。オムロン ヘルスケアの FAQ では 0.37〜0.45 が一般的とされる） */
export const STRIDE_PER_HEIGHT = 0.45
/** 普通歩行（平地・時速 4km）の METs */
export const WALKING_METS = 3.0
export const WALKING_SPEED_KMH = 4.0

/**
 * 平らで固い地面を歩く速さごとの METs。
 * 出典：国立健康・栄養研究所「改訂版『身体活動のメッツ（METs）表』」（2012、コード 17152〜17230）
 * 3.2km/時 2.8・4.0km/時 3.0・4.5〜5.1km/時 3.5・5.6km/時 4.3・6.4km/時 5.0・7.2km/時 7.0
 */
const METS_BY_SPEED: readonly { belowKmh: number; mets: number }[] = [
  { belowKmh: 3.6, mets: 2.8 },
  { belowKmh: 4.5, mets: 3.0 },
  { belowKmh: 5.35, mets: 3.5 },
  { belowKmh: 6.0, mets: 4.3 },
  { belowKmh: 6.8, mets: 5.0 },
  { belowKmh: Number.POSITIVE_INFINITY, mets: 7.0 },
]

export function walkingMets(speedKmh: number): number {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) return WALKING_METS
  return METS_BY_SPEED.find((row) => speedKmh < row.belowKmh)!.mets
}

/** からだの情報（任意。端末だけに保存する） */
export interface BodySettings {
  heightCm?: number
  weightKg?: number
  /** 自分で測った歩幅（あれば身長からの目安より優先） */
  strideCm?: number
}

export const BODY_LIMITS = {
  heightCm: { min: 100, max: 220 },
  weightKg: { min: 20, max: 200 },
  strideCm: { min: 30, max: 120 },
} as const

const inRange = (value: number | undefined, { min, max }: { min: number; max: number }) =>
  value !== undefined && Number.isFinite(value) && value >= min && value <= max

/** 使う歩幅（m）と、どこから決めたか */
export function strideFor(body: BodySettings): { strideM: number; basis: 'measured' | 'height' | 'default' } {
  if (inRange(body.strideCm, BODY_LIMITS.strideCm)) return { strideM: body.strideCm! / 100, basis: 'measured' }
  if (inRange(body.heightCm, BODY_LIMITS.heightCm)) return { strideM: Math.round(body.heightCm! * STRIDE_PER_HEIGHT) / 100, basis: 'height' }
  return { strideM: DEFAULT_STRIDE_M, basis: 'default' }
}

export function weightFor(body: BodySettings): number {
  return inRange(body.weightKg, BODY_LIMITS.weightKg) ? body.weightKg! : DEFAULT_WEIGHT_KG
}

/** センサーで測った歩行（その日の分） */
export interface MeasuredWalk {
  /** センサーで数えた歩数 */
  steps: number
  /** 歩いていた時間（ミリ秒） */
  activeMs: number
}

export interface DailyActivity {
  distanceKm: number
  minutes: number
  kcal: number
  /** 歩いた時間のうち、センサーで測った分（分） */
  measuredMinutes: number
  /** 測った分の平均の速さ（測っていなければ null） */
  speedKmh: number | null
  strideM: number
  weightKg: number
}

/** 速さがこの範囲から外れる測定は、歩いた時間としては信用しない（センサーの誤検出など） */
const PLAUSIBLE_SPEED_KMH = { min: 1.5, max: 8 }

/**
 * その日の距離・時間・カロリー。
 * steps：その日の歩数（サーバーの記録）。measured：この端末のセンサーで測った分（steps より多ければ steps に合わせる）
 */
export function dailyActivity(steps: number, body: BodySettings = {}, measured: MeasuredWalk | null = null): DailyActivity {
  const { strideM } = strideFor(body)
  const weightKg = weightFor(body)
  const total = Math.max(0, steps)
  const distanceKm = (total * strideM) / 1000

  let measuredSteps = 0
  let measuredHours = 0
  let speedKmh: number | null = null
  if (measured && measured.steps > 0 && measured.activeMs > 0) {
    const s = Math.min(measured.steps, total)
    const h = (measured.activeMs * (s / measured.steps)) / 3_600_000
    const v = h > 0 ? (s * strideM) / 1000 / h : 0
    if (v >= PLAUSIBLE_SPEED_KMH.min && v <= PLAUSIBLE_SPEED_KMH.max) {
      measuredSteps = s
      measuredHours = h
      speedKmh = v
    }
  }
  // 測れなかった歩数は、時速 4km で歩いたものとする
  const restHours = ((total - measuredSteps) * strideM) / 1000 / WALKING_SPEED_KMH
  const kcal = 1.05 * weightKg * (walkingMets(speedKmh ?? WALKING_SPEED_KMH) * measuredHours + WALKING_METS * restHours)
  return {
    distanceKm,
    minutes: (measuredHours + restHours) * 60,
    kcal,
    measuredMinutes: measuredHours * 60,
    speedKmh,
    strideM,
    weightKg,
  }
}

/** 歩数だけからの距離（グラフの合計など。歩幅は既定か、からだの情報から） */
export function estimateDistanceKm(steps: number, body: BodySettings = {}): number {
  return dailyActivity(steps, body).distanceKm
}

export function estimateCaloriesKcal(steps: number, body: BodySettings = {}): number {
  return dailyActivity(steps, body).kcal
}

/** 計算の前提の短い説明（「歩幅70cm・体重60kg」など） */
export function activityBasisLabel(activity: Pick<DailyActivity, 'strideM' | 'weightKg'>): string {
  return `歩幅${Math.round(activity.strideM * 100)}cm・体重${activity.weightKg}kg`
}
