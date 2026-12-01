// 大・中・小スポットの報酬と表示。サーバー（Supabase の SQL）とモックで同じ値を使う
import { distanceMeters, type LatLng } from './geo'
import type { SpotTier } from './types'
import { MAX_ACCEPTABLE_ACCURACY_M, type CheckInJudgement, type PositionReading } from './checkin'

export interface TierInfo {
  label: string
  /** はじめての訪問のコイン（小スポットは毎回この値） */
  firstCoins: number
  /** 2 回目からの訪問で、1 日 1 回もらえるコイン */
  repeatCoins: number
  /** 大スポットだけ、はじめての訪問で限定アイテムがもらえる */
  hasItem: boolean
}

export const SPOT_TIERS: Record<SpotTier, TierInfo> = {
  large: { label: '大スポット', firstCoins: 100, repeatCoins: 20, hasItem: true },
  medium: { label: '中スポット', firstCoins: 50, repeatCoins: 10, hasItem: false },
  small: { label: '小スポット', firstCoins: 5, repeatCoins: 5, hasItem: false },
}

/** 小スポット（近くのお店）は、同じお店で 1 日 1 回、1 日あわせてこの回数まで */
export const SMALL_SPOT_DAILY_LIMIT = 10
/** 小スポットのチェックイン半径（お店は小さいので狭くする） */
export const SMALL_SPOT_RADIUS_M = 40
/** 小スポットで、GPS の誤差として足す距離の上限 */
export const SMALL_SPOT_ACCURACY_CAP_M = 30

/** 表示の色（Tailwind のクラス） */
export const TIER_STYLES: Record<SpotTier, { badge: string; ring: string; banner: string; hex: string }> = {
  large: { badge: 'border-mikan-600 bg-mikan-100 text-mikan-800', ring: 'border-mikan-500', banner: 'bg-mikan-500', hex: '#f39800' },
  medium: { badge: 'border-seto-600 bg-seto-100 text-seto-700', ring: 'border-seto-500', banner: 'bg-seto-500', hex: '#2aa5bd' },
  small: { badge: 'border-leaf-600 bg-leaf-100 text-leaf-700', ring: 'border-leaf-500', banner: 'bg-leaf-500', hex: '#4caf50' },
}

/** 報酬の説明（「はじめて100コイン＋限定アイテム・2回目から1日1回20コイン」など） */
export function tierRewardText(tier: SpotTier): string {
  const t = SPOT_TIERS[tier]
  if (tier === 'small') return `1日1回 ${t.firstCoins}コイン（1日${SMALL_SPOT_DAILY_LIMIT}か所まで）`
  return `はじめて ${t.firstCoins}コイン${t.hasItem ? '＋限定アイテム' : ''}・2回目から1日1回 ${t.repeatCoins}コイン`
}

/** 中スポットに出す軽い説明（説明文の最初の 1 文） */
export function shortDescription(spot: { description: string }): string {
  const end = spot.description.indexOf('。')
  return end === -1 ? spot.description : spot.description.slice(0, end + 1)
}

/** 一覧などに出す報酬の短い説明（大：限定アイテム名、中：コイン） */
export function spotRewardLabel(tier: SpotTier, itemName: string | undefined): string {
  if (tier === 'large') return `限定アイテム：${itemName ?? '―'}＋${SPOT_TIERS.large.firstCoins}コイン`
  return `${SPOT_TIERS[tier].label}：はじめて${SPOT_TIERS[tier].firstCoins}コイン`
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
