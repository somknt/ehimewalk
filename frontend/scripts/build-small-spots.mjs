// 小スポット（愛媛県内のお店）のデータを OpenStreetMap から作る。
// アプリは実行中に外部へ問い合わせず、このデータ（public/data/ehime-small-spots.json）だけを使う
// （現在地を外に送らない・外部サービスの混雑や停止の影響を受けない）。
//
// 使い方（データを新しくしたいとき）：node frontend/scripts/build-small-spots.mjs
// データ：© OpenStreetMap contributors（ODbL）。https://www.openstreetmap.org/copyright
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(here, '..', 'public', 'data', 'ehime-small-spots.json')
// overpass-api.de が使えないときのために、ほかの公開サーバーも順に試す
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
const UA = 'EhimeWalk/1.0 (https://ehime-walk.vercel.app; contest app; data build script)'

const QUERY = `[out:json][timeout:300];
area["ISO3166-2"="JP-38"]->.ehime;
(
  node["shop"]["name"](area.ehime);
  node["amenity"~"^(cafe|restaurant|fast_food|ice_cream)$"]["name"](area.ehime);
);
out;`

// 画面に出す種類（それ以外の shop は「お店」）
const SHOP = {
  convenience: 'コンビニ', supermarket: 'スーパー', bakery: 'パン屋', confectionery: 'お菓子屋', books: '本屋',
  clothes: '服屋', chemist: 'ドラッグストア', hairdresser: '美容室', greengrocer: '八百屋', butcher: '精肉店',
  seafood: '鮮魚店', department_store: 'デパート', gift: 'みやげ物店', mall: 'ショッピングモール',
}
const AMENITY = { cafe: 'カフェ', restaurant: '飲食店', fast_food: 'ファストフード', ice_cream: 'アイス屋' }

async function fetchData() {
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'User-Agent': UA },
        body: new URLSearchParams({ data: QUERY }),
        signal: AbortSignal.timeout(330_000),
      })
      if (!res.ok) {
        console.warn(url, res.status)
        continue
      }
      return { url, json: await res.json() }
    } catch (e) {
      console.warn(url, e.message)
    }
  }
  throw new Error('どの Overpass サーバーからも取得できませんでした')
}

const { url, json } = await fetchData()
const categories = [...new Set([...Object.values(SHOP), ...Object.values(AMENITY), 'お店'])]
const spots = []
for (const el of json.elements ?? []) {
  const name = el.tags?.name?.trim()
  if (el.type !== 'node' || !name || typeof el.lat !== 'number' || typeof el.lon !== 'number') continue
  const label = (el.tags.shop && (SHOP[el.tags.shop] ?? 'お店')) || AMENITY[el.tags.amenity] || 'お店'
  // [ID, 名前, 種類の番号, 緯度, 経度]（ファイルを小さくするため配列にする。座標は小数 5 桁 ≒ 1m）
  spots.push([el.id, name.slice(0, 60), categories.indexOf(label), Number(el.lat.toFixed(5)), Number(el.lon.toFixed(5))])
}
spots.sort((a, b) => a[3] - b[3] || a[4] - b[4])
const data = {
  source: '© OpenStreetMap contributors (ODbL)',
  fetchedFrom: url,
  generatedAt: new Date().toISOString(),
  osmBase: json.osm3s?.timestamp_osm_base ?? null,
  categories,
  spots,
}
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(data))
console.log(`${spots.length} spots -> ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`)

// サーバー（Supabase）にも同じお店を入れる SQL。チェックインのとき、お店の場所をサーバーが確かめるために使う
const SQL_OUT = path.join(here, '..', '..', 'supabase', 'migrations', '007_small_spots_data.sql')
const q = (s) => `'${String(s).replaceAll("'", "''")}'`
const rows = spots.map(([id, name, category, lat, lng]) => `(${q('node/' + id)}, ${q(name)}, ${q(categories[category])}, ${lat}, ${lng})`)
const chunks = []
for (let i = 0; i < rows.length; i += 400) chunks.push(rows.slice(i, i + 400))
const sql = `-- =============================================================================
-- えひめウォーククエスト：007 小スポット（愛媛県内のお店）のデータ。006 のあとに実行する。何回実行してもよい
-- frontend/scripts/build-small-spots.mjs が作ったファイル（手で直さない）。${spots.length} 件
-- データ：© OpenStreetMap contributors（ODbL） https://www.openstreetmap.org/copyright
-- OpenStreetMap のデータの日時：${data.osmBase ?? '不明'}
-- =============================================================================

begin;
delete from public.small_spots;
${chunks.map((c) => `insert into public.small_spots (osm_id, name, category, latitude, longitude) values\n  ${c.join(',\n  ')};`).join('\n')}
commit;
`
fs.writeFileSync(SQL_OUT, sql)
console.log(`SQL -> ${SQL_OUT} (${(fs.statSync(SQL_OUT).size / 1024).toFixed(0)} KB)`)
