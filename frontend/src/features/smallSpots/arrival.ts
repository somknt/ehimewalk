import type { SmallSpot } from '../../api'
import { SPOTS } from '../../data/spots'
import { judgeCheckIn, type PositionReading } from '../../domain/checkin'
import { judgeSmallSpot } from '../../domain/spotTiers'
import type { TouristSpot } from '../../domain/types'

/** 到着したスポット（登録スポットか、近くのお店） */
export type ArrivalTarget = { tier: 'large' | 'medium'; spot: TouristSpot } | { tier: 'small'; spot: SmallSpot }

export const arrivalKey = (target: ArrivalTarget) => (target.tier === 'small' ? `small:${target.spot.osmId}` : `spot:${target.spot.spotId}`)

/**
 * いまの位置で着いているスポット。大 → 中 → 小 の順に、近いものを 1 つ選ぶ。
 * skip：表示を閉じた・今日チェックイン済みのもの（arrivalKey）
 */
export function findArrival(position: PositionReading, smallSpots: readonly SmallSpot[], skip: ReadonlySet<string>): ArrivalTarget | null {
  const registered = SPOTS.map((spot) => ({ spot, judgement: judgeCheckIn(spot, position) }))
    .filter(
      (c): c is { spot: TouristSpot; judgement: { status: 'success'; distanceM: number } } =>
        c.judgement.status === 'success' && !skip.has(`spot:${c.spot.spotId}`),
    )
    .sort((a, b) => Number(b.spot.tier === 'large') - Number(a.spot.tier === 'large') || a.judgement.distanceM - b.judgement.distanceM)
  if (registered[0]) return { tier: registered[0].spot.tier, spot: registered[0].spot }

  let nearest: { spot: SmallSpot; distanceM: number } | null = null
  for (const spot of smallSpots) {
    if (skip.has(`small:${spot.osmId}`)) continue
    const j = judgeSmallSpot(spot, position)
    if (j.status === 'success' && (!nearest || j.distanceM < nearest.distanceM)) nearest = { spot, distanceM: j.distanceM }
  }
  return nearest ? { tier: 'small', spot: nearest.spot } : null
}
