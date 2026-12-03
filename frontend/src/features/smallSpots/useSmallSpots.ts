import { useEffect, useMemo, useState } from 'react'
import type { SmallSpot } from '../../api'
import { distanceMeters, type LatLng } from '../../domain/geo'
import { loadSmallSpotsAround } from './smallSpotData'

/** 読み込む範囲（緯度・経度の差）。2km より少し広い */
const LAT_SPAN = 0.03
const LNG_SPAN = 0.035

export type SmallSpotsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; spots: (SmallSpot & { distanceM: number })[] }
  | { status: 'error' }

/**
 * center のまわり（maxDistanceM 以内）の小スポットを近い順に、maxShown 件まで。center が null なら探さない。
 * データは center のまわりのマスだけを読み込む
 */
export function useSmallSpots(center: LatLng | null, { maxShown = 30, maxDistanceM = 2000 } = {}): SmallSpotsState {
  // 位置が少し動くたびに読み直したり並べ直したりしないよう、約 10m 単位にそろえる
  const lat = center ? Math.round(center.latitude * 1e4) / 1e4 : null
  const lng = center ? Math.round(center.longitude * 1e4) / 1e4 : null
  // 読み込みは約 1km 単位（0.01 度）で行う（読み込み済みのマスは使い回す）
  const loadLat = lat === null ? null : Math.round(lat * 100) / 100
  const loadLng = lng === null ? null : Math.round(lng * 100) / 100
  const [loaded, setLoaded] = useState<{ key: string; spots: SmallSpot[] | 'error' } | null>(null)
  const loadKey = loadLat === null || loadLng === null ? null : `${loadLat},${loadLng}`

  useEffect(() => {
    if (loadLat === null || loadLng === null || loadKey === null) return
    let ignore = false
    loadSmallSpotsAround(loadLat, loadLng, LAT_SPAN + 0.01, LNG_SPAN + 0.01).then(
      (spots) => !ignore && setLoaded({ key: loadKey, spots }),
      () => !ignore && setLoaded({ key: loadKey, spots: 'error' }),
    )
    return () => {
      ignore = true
    }
  }, [loadLat, loadLng, loadKey])

  return useMemo((): SmallSpotsState => {
    if (lat === null || lng === null) return { status: 'idle' }
    // 少し動いて読み直している間は、前のデータを使う（前の場所から 1km 以内なので、範囲はほぼ重なる）
    if (loaded === null) return { status: 'loading' }
    if (loaded.spots === 'error') return { status: 'error' }
    const here = { latitude: lat, longitude: lng }
    const spots = loaded.spots
      // 先に緯度・経度で大まかに絞ってから距離を計算する
      .filter((s) => Math.abs(s.latitude - lat) < LAT_SPAN && Math.abs(s.longitude - lng) < LNG_SPAN)
      .map((spot) => ({ ...spot, distanceM: Math.round(distanceMeters(here, spot)) }))
      .filter((s) => s.distanceM <= maxDistanceM)
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, maxShown)
    return { status: 'ready', spots }
  }, [loaded, lat, lng, maxShown, maxDistanceM])
}
