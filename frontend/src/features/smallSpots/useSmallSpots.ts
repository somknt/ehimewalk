import { useEffect, useMemo, useState } from 'react'
import type { SmallSpot } from '../../api'
import { distanceMeters, type LatLng } from '../../domain/geo'
import { loadSmallSpots } from './smallSpotData'

/** 一覧と地図に出す近くのお店の数と範囲 */
const MAX_SHOWN = 30
const MAX_DISTANCE_M = 2000

export type SmallSpotsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; spots: (SmallSpot & { distanceM: number })[] }
  | { status: 'error' }

/** center のまわり（2km 以内）のお店を近い順に。center が null なら探さない */
export function useSmallSpots(center: LatLng | null): SmallSpotsState {
  const [all, setAll] = useState<SmallSpot[] | 'error' | null>(null)
  const wanted = center !== null

  useEffect(() => {
    if (!wanted) return
    let ignore = false
    loadSmallSpots().then(
      (spots) => !ignore && setAll(spots),
      () => !ignore && setAll('error'),
    )
    return () => {
      ignore = true
    }
  }, [wanted])

  // 位置が少し動くたびに並べ直さないよう、約 10m 単位にそろえる
  const lat = center ? Math.round(center.latitude * 1e4) / 1e4 : null
  const lng = center ? Math.round(center.longitude * 1e4) / 1e4 : null
  return useMemo((): SmallSpotsState => {
    if (lat === null || lng === null) return { status: 'idle' }
    if (all === null) return { status: 'loading' }
    if (all === 'error') return { status: 'error' }
    const here = { latitude: lat, longitude: lng }
    const spots = all
      // 先に緯度・経度で大まかに絞ってから距離を計算する（約 2,000 件）
      .filter((s) => Math.abs(s.latitude - lat) < 0.03 && Math.abs(s.longitude - lng) < 0.035)
      .map((spot) => ({ ...spot, distanceM: Math.round(distanceMeters(here, spot)) }))
      .filter((s) => s.distanceM <= MAX_DISTANCE_M)
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, MAX_SHOWN)
    return { status: 'ready', spots }
  }, [all, lat, lng])
}
