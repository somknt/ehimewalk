// 大・中・小スポットの報酬と表示。サーバー（Supabase の public.spot_reward_rules、011）とモックで同じ値を使う
import { distanceMeters, type LatLng } from './geo'
import { exchangePrice } from './mikanPoints'
import type { Rarity, SpotTier } from './types'
import { MAX_ACCEPTABLE_ACCURACY_M, REACH_RADIUS_M, type CheckInJudgement, type PositionReading } from './checkin'
export { REACH_RADIUS_M }

/**
 * 再獲得を 1 回に限る期間
 * none：期間の制限なし（時間をあけるだけ）/ weekly：月曜始まりの 1 週間 / monthly：日本時間の 1 か月
 */
export type RepeatPeriod = 'none' | 'weekly' | 'monthly'

export interface TierInfo {
  label: string
  /** 初回の報酬（小：そのスポットではじめて受け取るとき / 中・大：はじめて訪れたとき） */
  firstCoins: number
  /** 再獲得の報酬 */
  repeatCoins: number
  /** 再獲得までにあける時間（前に受け取ってから） */
  repeatMinHours: number
  repeatPeriod: RepeatPeriod
  /** 中・大スポットには限定アイテムがある（訪れたあと、みかんポイントで交換する。domain/mikanPoints.ts） */
  hasItem: boolean
}

/** 2026-12-02 決定 */
export const SPOT_TIERS: Record<SpotTier, TierInfo> = {
  large: { label: '大スポット', firstCoins: 200, repeatCoins: 150, repeatMinHours: 0, repeatPeriod: 'monthly', hasItem: true },
  medium: { label: '中スポット', firstCoins: 100, repeatCoins: 75, repeatMinHours: 72, repeatPeriod: 'weekly', hasItem: true },
  small: { label: '小スポット', firstCoins: 25, repeatCoins: 20, repeatMinHours: 10, repeatPeriod: 'none', hasItem: false },
}

/** 小スポットで報酬を受け取れるのは、1 日あわせてこの数まで */
export const SMALL_SPOT_DAILY_LIMIT = 10
/** 小スポットのチェックイン半径（円と同じ 80m。サーバーは supabase/migrations/016_reach_80m.sql） */
export const SMALL_SPOT_RADIUS_M = REACH_RADIUS_M
/** 小スポットで、GPS の誤差として足す距離の上限 */
export const SMALL_SPOT_ACCURACY_CAP_M = 30

/** スポットの段階のしるし：みかんの数（小 1 個・中 2 個・大 3 個。2026-12-08 決定。前は王冠・星） */
export const TIER_MIKANS: Record<SpotTier, 1 | 2 | 3> = { small: 1, medium: 2, large: 3 }

/** 「大スポット（みかん3個）」 */
export function tierMikanLabel(tier: SpotTier): string {
  return `${SPOT_TIERS[tier].label}（みかん${TIER_MIKANS[tier]}個）`
}

/** 表示の色（Tailwind のクラス。2026-12-08 決定）。みかん 3 個（大）：濃いオレンジ、2 個（中）：黄色、1 個（小）：黄緑 */
export const TIER_STYLES: Record<SpotTier, { badge: string; ring: string; banner: string; hex: string }> = {
  large: { badge: 'border-orange-700 bg-orange-100 text-orange-900', ring: 'border-orange-600', banner: 'bg-orange-600', hex: '#e8590c' },
  medium: { badge: 'border-yellow-500 bg-yellow-100 text-yellow-900', ring: 'border-yellow-400', banner: 'bg-yellow-500', hex: '#f5c518' },
  small: { badge: 'border-lime-600 bg-lime-100 text-lime-900', ring: 'border-lime-500', banner: 'bg-lime-500', hex: '#8cc63f' },
}

/** 再獲得の条件の説明 */
export function repeatRuleText(tier: SpotTier): string {
  const t = SPOT_TIERS[tier]
  if (t.repeatPeriod === 'monthly') return `月が替わるごとに1回 ${t.repeatCoins}コイン`
  if (t.repeatPeriod === 'weekly') return `${t.repeatMinHours / 24}日あけて週1回 ${t.repeatCoins}コイン`
  return `${t.repeatMinHours}時間あけるとまた ${t.repeatCoins}コイン`
}

/** 報酬の説明（「はじめて 200コイン・月が替わるごとに1回 150コイン。限定アイテムはみかんポイントで交換」など） */
export function tierRewardText(tier: SpotTier): string {
  const t = SPOT_TIERS[tier]
  const limit = tier === 'small' ? `（1日${SMALL_SPOT_DAILY_LIMIT}か所まで）` : ''
  return `はじめて ${t.firstCoins}コイン・${repeatRuleText(tier)}${limit}${t.hasItem ? '。限定アイテムは訪れたあとみかんポイントで交換' : ''}`
}

/** 中スポットに出す軽い説明（説明文の最初の 1 文） */
export function shortDescription(spot: { description: string }): string {
  const end = spot.description.indexOf('。')
  return end === -1 ? spot.description : spot.description.slice(0, end + 1)
}

/** 一覧などに出す報酬の短い説明（限定アイテムは、交換に使うみかんポイントも出す） */
export function spotRewardLabel(tier: SpotTier, item: { name: string; rarity: Rarity } | undefined): string {
  const coins = SPOT_TIERS[tier].firstCoins
  if (item) return `はじめて${coins}コイン・限定アイテム「${item.name}」は${exchangePrice(item.rarity).toLocaleString('ja-JP')}みかんポイントで交換`
  return `${SPOT_TIERS[tier].label}：はじめて${coins}コイン`
}

/** 日本時間の日付（YYYY-MM-DD） */
function jstDate(at: Date): string {
  return new Date(at.getTime() + 9 * 3600_000).toISOString().slice(0, 10)
}
/** 日本時間の日付 YYYY-MM-DD の 0 時（UTC の Date） */
function jstMidnight(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00+09:00`)
}
function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
/** その週の月曜日（YYYY-MM-DD） */
function weekStart(dateKey: string): string {
  const dow = new Date(`${dateKey}T00:00:00Z`).getUTCDay() // 0 = 日曜
  return addDays(dateKey, -((dow + 6) % 7))
}

/**
 * 次に再獲得できる日時（サーバーの private.spot_next_claim_at と同じ規則）。
 * lastClaimAt が null なら、まだ受け取ったことがない（初回の報酬になる）ので null を返す
 */
export function nextClaimAt(tier: SpotTier, lastClaimAt: Date | null, now: Date): Date | null {
  if (!lastClaimAt) return null
  const t = SPOT_TIERS[tier]
  let next = new Date(lastClaimAt.getTime() + t.repeatMinHours * 3600_000)
  const today = jstDate(now)
  const lastDate = jstDate(lastClaimAt)
  if (t.repeatPeriod === 'weekly' && lastDate >= weekStart(today)) {
    const nextWeek = jstMidnight(addDays(weekStart(today), 7))
    if (nextWeek > next) next = nextWeek
  }
  if (t.repeatPeriod === 'monthly' && lastDate.slice(0, 7) === today.slice(0, 7)) {
    const [y, m] = today.split('-').map(Number)
    const nextMonth = jstMidnight(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`)
    if (nextMonth > next) next = nextMonth
  }
  return next
}

/** 再獲得の期間キー（サーバーの private.repeat_period_key と同じ形） */
export function repeatPeriodKey(tier: SpotTier, now: Date): string {
  const t = SPOT_TIERS[tier]
  const today = jstDate(now)
  if (t.repeatPeriod === 'weekly') return `W:${weekStart(today)}`
  if (t.repeatPeriod === 'monthly') return `M:${today.slice(0, 7)}`
  return `H:${new Date(now.getTime() + 9 * 3600_000).toISOString().replace(/\D/g, '').slice(0, 14)}`
}

/** 次に受け取れる日時の表示（「12月3日 4:30 から」など。日本時間） */
export function formatNextReward(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const parts = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d)
  return `${parts} から`
}

/** 小スポットのチェックイン判定（登録スポットと同じ考え方で、半径と誤差の上限を小さくする） */
export function judgeSmallSpot(spot: LatLng, position: PositionReading): CheckInJudgement {
  if (!Number.isFinite(position.accuracyM) || position.accuracyM > MAX_ACCEPTABLE_ACCURACY_M) {
    return { status: 'low_accuracy', accuracyM: position.accuracyM }
  }
  const distanceM = Math.round(distanceMeters(spot, position))
  const allowedM = SMALL_SPOT_RADIUS_M + Math.min(Math.max(0, position.accuracyM), SMALL_SPOT_ACCURACY_CAP_M)
  return distanceM <= allowedM ? { status: 'success', distanceM } : { status: 'too_far', distanceM, allowedM }
}
