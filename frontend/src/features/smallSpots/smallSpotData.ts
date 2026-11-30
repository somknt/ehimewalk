// 小スポット（愛媛県内のお店）のデータ。OpenStreetMap から作ってアプリに同梱している
// （frontend/scripts/build-small-spots.mjs）。実行中は外部に問い合わせないので、現在地は端末の外に出ない。
// データ：© OpenStreetMap contributors（ODbL）
import type { SmallSpot } from '../../api'

interface RawData {
  categories: string[]
  /** [OSM の node ID, 名前, 種類の番号, 緯度, 経度] */
  spots: [number, string, number, number, number][]
}

let loading: Promise<SmallSpot[]> | null = null

/** 愛媛県内のお店をすべて読み込む（1 回だけ。失敗したら次に呼んだときにやり直す） */
export function loadSmallSpots(): Promise<SmallSpot[]> {
  loading ??= fetch(`${import.meta.env.BASE_URL}data/ehime-small-spots.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`small spots ${res.status}`)
      return res.json() as Promise<RawData>
    })
    .then((data) =>
      data.spots.map(([id, name, category, latitude, longitude]) => ({
        osmId: `node/${id}`,
        name,
        category: data.categories[category] ?? 'お店',
        latitude,
        longitude,
      })),
    )
    .catch((error: unknown) => {
      loading = null
      throw error
    })
  return loading
}
