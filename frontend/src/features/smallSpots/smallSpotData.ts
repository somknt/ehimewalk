// 小スポット（愛媛県内のお店・公園・神社など）のデータ。OpenStreetMap から作り、0.05 度のマスごとの JSON で配る
// （frontend/scripts/spots/fetch-small-spots.mjs → public/data/small-spots/）。サーバーの 010 と同じデータ。
// 同じサイトの静的なファイルを読むだけなので、現在地は端末の外に出ない。
// データ：© OpenStreetMap contributors（ODbL）
import type { SmallSpot } from '../../api'
import { CATEGORY_LABELS } from '../../domain/spotCategories'

interface CellIndex {
  cell: number
  cells: string[]
}
/** [OSM の ID（node/123 など）, 名前, 分類, 緯度, 経度, 市町コード] */
type CellRow = [string, string, string, number, number, string]

const BASE = `${import.meta.env.BASE_URL}data/small-spots/`
let indexLoading: Promise<{ cell: number; cells: ReadonlySet<string> }> | null = null
const cellLoading = new Map<string, Promise<SmallSpot[]>>()

function loadIndex() {
  indexLoading ??= fetch(`${BASE}index.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`small spots index ${res.status}`)
      return res.json() as Promise<CellIndex>
    })
    .then((data) => ({ cell: data.cell, cells: new Set(data.cells) }))
    .catch((error: unknown) => {
      indexLoading = null
      throw error
    })
  return indexLoading
}

function loadCell(key: string): Promise<SmallSpot[]> {
  let loading = cellLoading.get(key)
  if (!loading) {
    loading = fetch(`${BASE}${key}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`small spots ${key} ${res.status}`)
        return res.json() as Promise<CellRow[]>
      })
      .then((rows) =>
        rows.map(([osmId, name, category, latitude, longitude, municipalityCode]) => ({
          osmId,
          name,
          category: CATEGORY_LABELS[category] ?? 'お店',
          categoryCode: category,
          municipalityCode,
          latitude,
          longitude,
        })),
      )
      .catch((error: unknown) => {
        cellLoading.delete(key)
        throw error
      })
    cellLoading.set(key, loading)
  }
  return loading
}

/** マスのキー（例：676_2655）。地点のまわり（緯度 ±latSpan・経度 ±lngSpan）にかかるもの */
export function cellKeysAround(latitude: number, longitude: number, latSpan: number, lngSpan: number, cell: number): string[] {
  const keys: string[] = []
  for (let y = Math.floor((latitude - latSpan) / cell); y <= Math.floor((latitude + latSpan) / cell); y++) {
    for (let x = Math.floor((longitude - lngSpan) / cell); x <= Math.floor((longitude + lngSpan) / cell); x++) keys.push(`${y}_${x}`)
  }
  return keys
}

/** 地点のまわりのマスを読み込む（読み込んだマスは覚えておく。失敗したマスは次に呼んだときにやり直す） */
export async function loadSmallSpotsAround(latitude: number, longitude: number, latSpan: number, lngSpan: number): Promise<SmallSpot[]> {
  const index = await loadIndex()
  const keys = cellKeysAround(latitude, longitude, latSpan, lngSpan, index.cell).filter((key) => index.cells.has(key))
  const cells = await Promise.all(keys.map(loadCell))
  return cells.flat()
}
