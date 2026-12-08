// 小スポット（愛媛県内の日常のお店・公園・寺社・公共施設など）を OpenStreetMap からまとめて取り、
// 重複を除いて、Supabase に入れる SQL と、地図の表示用のファイルを作る。
//
// 使い方（リポジトリのルートで実行）：
//   node frontend/scripts/spots/fetch-small-spots.mjs --count            件数だけを数える（軽い問い合わせ 1 回）
//   node frontend/scripts/spots/fetch-small-spots.mjs --confirm          取得してファイルを作る（重い問い合わせ 1 回。承認を得てから）
//   node frontend/scripts/spots/fetch-small-spots.mjs --confirm --offline  前回の取得結果（.cache）だけで作り直す
//
// 守ること
// - Overpass への問い合わせは 1 回の実行で 1 回（市町の境界は別に 1 回。どちらも 7 日間は .cache を使う）
// - 取得範囲は愛媛県の行政区域（ISO3166-2 JP-38）。市町の境界で判定し、県外の点は捨てる
// - 学校・個人宅・私有地になりやすい種類は取らない。名前のない地物は取らない
// - 遊歩道・河川敷などの線の地物は、安全な地点を自動で選べないため取らない（中スポットとして人が選ぶ）
// - 大きな公園（外形の対角が 600m を超える）は、中心が安全な場所とは限らないため「要確認」にして登録しない
// - データ：© OpenStreetMap contributors（ODbL）。アプリの地図とスポット一覧に出典を表示する
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMunicipalityLocator, MUNICIPALITIES, overpass } from './overpass.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const args = new Set(process.argv.slice(2))

/**
 * 取る種類と、アプリの分類（category）。filter はスポットのフィルターのまとまり
 * key=value の組を Overpass の問い合わせにもそのまま使う
 */
export const SMALL_SPOT_TAGS = [
  { tag: 'shop=convenience', category: 'convenience', label: 'コンビニ', filter: 'convenience' },
  { tag: 'shop=supermarket', category: 'supermarket', label: 'スーパー', filter: 'commercial' },
  { tag: 'shop=chemist', category: 'drugstore', label: 'ドラッグストア', filter: 'commercial' },
  { tag: 'shop=books', category: 'bookstore', label: '本屋', filter: 'commercial' },
  { tag: 'shop=bakery', category: 'bakery', label: 'パン屋', filter: 'food' },
  { tag: 'shop=clothes', category: 'clothes', label: '服屋', filter: 'commercial' },
  { tag: 'shop=gift', category: 'general_store', label: '雑貨店', filter: 'commercial' },
  { tag: 'shop=variety_store', category: 'general_store', label: '雑貨店', filter: 'commercial' },
  { tag: 'shop=general', category: 'general_store', label: '個人商店', filter: 'commercial' },
  { tag: 'amenity=restaurant', category: 'restaurant', label: '飲食店', filter: 'food' },
  { tag: 'amenity=cafe', category: 'cafe', label: 'カフェ', filter: 'food' },
  { tag: 'amenity=fast_food', category: 'fast_food', label: 'ファストフード', filter: 'food' },
  { tag: 'amenity=pharmacy', category: 'pharmacy', label: '薬局', filter: 'commercial' },
  { tag: 'amenity=library', category: 'library', label: '図書館', filter: 'culture' },
  { tag: 'amenity=community_centre', category: 'community_centre', label: '公民館', filter: 'public' },
  { tag: 'amenity=post_office', category: 'post_office', label: '郵便局', filter: 'public' },
  { tag: 'amenity=place_of_worship', category: 'worship', label: '神社・寺院', filter: 'worship' },
  { tag: 'leisure=park', category: 'park', label: '公園', filter: 'park' },
  { tag: 'leisure=sports_centre', category: 'sports_centre', label: '体育館', filter: 'public' },
  { tag: 'historic=memorial', category: 'monument', label: '石碑・記念碑', filter: 'culture' },
  { tag: 'historic=monument', category: 'monument', label: '石碑・記念碑', filter: 'culture' },
  { tag: 'tourism=artwork', category: 'artwork', label: '銅像・アート', filter: 'culture' },
  { tag: 'railway=station', category: 'station', label: '駅', filter: 'public' },
  // バス停は道路の脇で立ち止まることになり、上り・下りで件数も多いため、いまは取らない（2026-12-02 決定。--with-bus-stops で取る）
  { tag: 'highway=bus_stop', category: 'bus_stop', label: 'バス停', filter: 'public', enabled: args.has('--with-bus-stops') },
].filter((t) => t.enabled !== false)
/** 神社・寺院は宗教で分ける */
const WORSHIP = { shinto: { category: 'shrine', label: '神社' }, buddhist: { category: 'temple', label: '寺院' } }
/** 名前にこれが入るものは、学校・子どもの施設・個人の敷地・事業所の可能性が高いので取らない */
const EXCLUDE_NAME = /(学校|小学校|中学校|高校|高等学校|大学|保育|幼稚園|こども園|学童|児童クラブ|病院|医院|クリニック|診療所|介護|老人ホーム|社宅|寮|宅$|邸$|私有地|工場|営業所|事務所|変電所|墓地|霊園|納骨)/
/**
 * 名前にこれが入るコンビニは取らない。ブランドがなくなったチェーン（OSM に古い名前が残っている）
 * - サークルK・サンクス：2018 年 11 月にファミリーマートへのブランドの切り替えが終わった（docs/evidence.md）
 * 同じ場所がいまファミリーマートなら、OSM で直されたあとに取り直せば入る
 */
const CLOSED_CONVENIENCE_NAME = /(サークル\s*[KＫkｋ]|ｻｰｸﾙ\s*[KＫkｋ]|circle\s*k|サンクス|ｻﾝｸｽ|sunkus)/i
/** 名前にこれが入るものは、お店などの出入口・駐車場の点で、立ち寄る場所ではないので取らない */
const NOT_A_PLACE_NAME = /(出入口|駐車場入口)/
/** 外形（公園・境内・建物など）の対角がこれを超えたら、中心が安全とは限らないので要確認にする */
const LARGE_PARK_DIAGONAL_M = 600
/** 同じ名前で、これより近い地物はまとめる（バス停の上り・下りなど） */
const MERGE_SAME_NAME_M = 80

const distanceM = (lat1, lon1, lat2, lon2) => {
  const r = Math.PI / 180
  const h = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

function selector(tag, setName) {
  const [k, v] = tag.split('=')
  return `nwr(area.${setName})["${k}"="${v}"]["name"]`
}

if (args.has('--count')) {
  // 種類ごとの件数（県全体）。データ本体は受け取らない
  const parts = SMALL_SPOT_TAGS.map((t) => `${selector(t.tag, 'a')};out count;`).join('\n')
  const query = `[out:json][timeout:300];\narea["ISO3166-2"="JP-38"]->.a;\n${parts}`
  const { data, fromCache, endpoint, fetchedAt } = await overpass('small-spots-count', query, { force: args.has('--force') })
  const counts = data.elements.filter((e) => e.type === 'count').map((e, i) => ({ tag: SMALL_SPOT_TAGS[i].tag, label: SMALL_SPOT_TAGS[i].label, ...e.tags }))
  console.log(`OSM：${fromCache ? 'キャッシュ' : endpoint}（${fetchedAt}）`)
  console.log(['種類', '名前', '合計', 'node', 'way', 'relation'].join('\t'))
  for (const c of counts) console.log([c.tag, c.label, c.total, c.nodes, c.ways, c.relations].join('\t'))
  const out = join(root, 'docs', 'spot-research', 'small-spot-counts.json')
  writeFileSync(out, JSON.stringify({ source: 'OpenStreetMap contributors (ODbL)', fetchedAt, counts }, null, 1))
  console.log(`→ ${out}（名前付きの地物の件数。重複・除外の前）`)
  process.exit(0)
}

if (!args.has('--confirm')) {
  console.error('取得には --confirm を付けてください（重い問い合わせを 1 回送ります。件数だけなら --count）。')
  process.exit(1)
}

// 公開の Overpass は、県全域の重い問い合わせだと 504 になりやすい。種類ごとに分けて、10 秒ずつあけて順番に問い合わせる
// （種類ごとに .cache に保存するので、途中で失敗しても、やり直したときは取れた種類を問い合わせない）
const data = { elements: [] }
let fetchedAt = null
const seenIds = new Set()
for (const t of SMALL_SPOT_TAGS) {
  const query = `[out:json][timeout:300];\narea["ISO3166-2"="JP-38"]->.a;\n${selector(t.tag, 'a')};\nout center bb tags qt;`
  let result = null
  // サーバーが混んでいて失敗したときは、1 分あけて 3 回までやり直す
  for (let attempt = 1; !result; attempt++) {
    try {
      result = await overpass(`small-spots-${t.tag.replace('=', '-')}`, query, { force: args.has('--force') && !args.has('--offline') })
    } catch (error) {
      if (attempt >= 3) throw error
      console.warn(`${t.tag}：失敗（${error.message}）。60 秒後にやり直します（${attempt}/3）`)
      await new Promise((r) => setTimeout(r, 60_000))
    }
  }
  fetchedAt = fetchedAt && fetchedAt < result.fetchedAt ? fetchedAt : result.fetchedAt
  let added = 0
  for (const el of result.data.elements) {
    const id = `${el.type}/${el.id}`
    if (seenIds.has(id)) continue
    seenIds.add(id)
    data.elements.push(el)
    added++
  }
  console.log(`${t.tag}：${result.fromCache ? 'キャッシュ' : result.endpoint} ${added} 件`)
  if (!result.fromCache) await new Promise((r) => setTimeout(r, 10_000))
}
console.log(`OSM（${fetchedAt}）、要素 ${data.elements.length} 件`)
const locator = await loadMunicipalityLocator()

const review = []
const picked = []
for (const el of data.elements) {
  const tags = el.tags ?? {}
  const name = String(tags.name ?? '').trim().slice(0, 60)
  // way・relation は、問い合わせの「out center bb」では bb（外形の範囲）だけが返る（center は付かない）。
  // Overpass の center も外形の範囲の中心なので、同じ点を bb から求める
  const b = el.bounds
  const lat = el.lat ?? el.center?.lat ?? (b ? (b.minlat + b.maxlat) / 2 : null)
  const lon = el.lon ?? el.center?.lon ?? (b ? (b.minlon + b.maxlon) / 2 : null)
  if (!name || lat == null || lon == null) continue
  const kind = SMALL_SPOT_TAGS.find((t) => {
    const [k, v] = t.tag.split('=')
    return tags[k] === v
  })
  if (!kind) continue
  if (EXCLUDE_NAME.test(name) || tags.access === 'private' || tags.access === 'no' || tags.disused || tags['disused:shop'] || tags.abandoned) continue
  if (NOT_A_PLACE_NAME.test(name)) continue
  if (kind.category === 'convenience' && CLOSED_CONVENIENCE_NAME.test(name)) continue
  const muni = locator.locate(lat, lon)
  if (!muni) continue
  let { category, label } = kind
  if (category === 'worship') {
    const w = WORSHIP[tags.religion]
    if (!w) continue // 神社・寺院以外の宗教施設は、いまは取らない（利用者への配慮が要るため、人が確認してから）
    ;({ category, label } = w)
  }
  const source = { osmId: `${el.type}/${el.id}`, lastEdit: el.timestamp ?? null }
  // 外形の大きなもの（公園・境内・大きな店など）は、中心が入口から遠かったり立入禁止だったりするので要確認にする
  if (el.bounds) {
    const d = distanceM(el.bounds.minlat, el.bounds.minlon, el.bounds.maxlat, el.bounds.maxlon)
    if (d > LARGE_PARK_DIAGONAL_M) {
      review.push({ ...source, name, municipality: muni.name, reason: `大きな${label}（対角約${Math.round(d)}m）。安全なチェックイン地点を人が選ぶ` })
      continue
    }
  }
  picked.push({
    ...source,
    name,
    category,
    label,
    filter: kind.filter,
    municipalityCode: muni.code,
    region: muni.region,
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
  })
}

// 同じ名前で近いもの（バス停の上り・下り、同じ店の建物と点など）をまとめる。地物の種類は node を優先
picked.sort((a, b) => a.name.localeCompare(b.name, 'ja') || a.lat - b.lat)
const merged = []
for (const p of picked) {
  const dup = merged.find((m) => m.name === p.name && distanceM(m.lat, m.lon, p.lat, p.lon) < MERGE_SAME_NAME_M)
  if (dup) {
    dup.mergedOsmIds.push(p.osmId)
    if (p.osmId.startsWith('node/') && !dup.osmId.startsWith('node/')) Object.assign(dup, { osmId: p.osmId, lat: p.lat, lon: p.lon })
    continue
  }
  merged.push({ ...p, mergedOsmIds: [] })
}
merged.sort((a, b) => a.municipalityCode.localeCompare(b.municipalityCode) || a.lat - b.lat || a.lon - b.lon)

// 市町ごと・分類ごとの件数
const byMuni = Object.fromEntries(MUNICIPALITIES.map((m) => [m.code, { name: m.name, total: 0, categories: {} }]))
for (const s of merged) {
  const m = byMuni[s.municipalityCode]
  m.total++
  m.categories[s.label] = (m.categories[s.label] ?? 0) + 1
}
const outDir = join(root, 'docs', 'spot-research')
writeFileSync(join(outDir, 'small-spots-summary.json'), JSON.stringify({ source: 'OpenStreetMap contributors (ODbL)', fetchedAt, total: merged.length, needsReview: review.length, byMunicipality: byMuni }, null, 1))
writeFileSync(join(outDir, 'small-spots-review.json'), JSON.stringify(review, null, 1))

// 地図の表示用（モックとオフラインの確認用）：0.05 度のマスごとのファイル
const CELL = 0.05
const cells = new Map()
for (const s of merged) {
  const key = `${Math.floor(s.lat / CELL)}_${Math.floor(s.lon / CELL)}`
  if (!cells.has(key)) cells.set(key, [])
  cells.get(key).push([s.osmId, s.name, s.category, s.lat, s.lon, s.municipalityCode])
}
const tileDir = join(root, 'frontend', 'public', 'data', 'small-spots')
mkdirSync(tileDir, { recursive: true })
for (const [key, rows] of cells) writeFileSync(join(tileDir, `${key}.json`), JSON.stringify(rows))
writeFileSync(join(tileDir, 'index.json'), JSON.stringify({ source: 'OpenStreetMap contributors (ODbL)', fetchedAt, cell: CELL, cells: [...cells.keys()].sort() }))

// Supabase に入れる SQL（public.spots に tier = 'small' で入れる。閉店・移転で OSM から消えたものは is_active = false にする）
const sqlString = (s) => `'${String(s).replace(/'/g, "''")}'`
// Supabase の SQL Editor は大きな SQL を実行できない（1.2MB で「Query is too large」）。
// 1 行を短くし（決まった値と ID・URL は SQL の中で作る）、いくつかのファイルに分ける。どのファイルも単独で実行できる
const SQL_PARTS = 3
const KIND_SHOP = ['convenience', 'supermarket', 'drugstore', 'bookstore', 'bakery', 'clothes', 'general_store', 'restaurant', 'cafe', 'fast_food', 'pharmacy']
const muniValues = MUNICIPALITIES.map((m) => `(${sqlString(m.code)}, ${sqlString(m.name)}, ${sqlString(m.region)})`).join(', ')
const perPart = Math.ceil(merged.length / SQL_PARTS)
const parts = []
for (let i = 0; i < merged.length; i += perPart) parts.push(merged.slice(i, i + perPart))
const migrationsDir = join(root, 'supabase', 'migrations')
parts.forEach((part, index) => {
  const n = index + 1
  const last = n === parts.length
  const sql = `-- =============================================================================
-- EhimeWalk：010 小スポット（愛媛県全域・OpenStreetMap）${n} / ${parts.length}。008 のあとに実行する。何回実行してもよい
-- 1 から順に実行する。全部で ${merged.length} 件、このファイルは ${part.length} 件
-- frontend/scripts/spots/fetch-small-spots.mjs が作ったファイル（手で直さない）
-- データ：© OpenStreetMap contributors（ODbL） https://www.openstreetmap.org/copyright
-- OpenStreetMap のデータの取得日時：${fetchedAt}
-- - spot_id は osm_<種類>_<番号>。同じ ID は上書きする（名前・位置・分類の更新）
${last ? `-- - 最後のファイル：${parts.length} つとも入っていれば、今回のデータにない OSM の小スポットを is_active = false にする（閉店・移転。記録は消さない）\n` : ''}-- =============================================================================

begin;
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, source_url, verified_at, is_active)
select 'osm_' || replace(v.osm_id, '/', '_'), v.name, '38', v.code, m.name, m.region, v.lat, v.lon,
       80, (case when v.category in (${KIND_SHOP.map(sqlString).join(', ')}) then 'shop' else 'landmark' end)::public.spot_kind, '{}', null, 'small', v.category,
       'osm', v.osm_id, 'https://www.openstreetmap.org/' || v.osm_id, ${sqlString(fetchedAt)}::timestamptz, true
  from (values
${part.map((s) => `  (${sqlString(s.osmId)}, ${sqlString(s.name)}, '${s.municipalityCode}', ${s.lat}, ${s.lon}, '${s.category}')`).join(',\n')}
  ) as v(osm_id, name, code, lat, lon, category)
  join (values ${muniValues}) as m(code, name, region) on m.code = v.code
on conflict (spot_id) do update set
  name = excluded.name, municipality_code = excluded.municipality_code, municipality = excluded.municipality,
  region = excluded.region, latitude = excluded.latitude, longitude = excluded.longitude, kind = excluded.kind,
  category = excluded.category, source_url = excluded.source_url, verified_at = excluded.verified_at,
  is_active = true, updated_at = pg_catalog.now()
where public.spots.tier = 'small';
${
  last
    ? `-- ${parts.length} つのファイルがすべて入ったときだけ、今回のデータにないものを無効にする（途中までのときは何もしない）
do $$
declare
  v_loaded integer;
begin
  select count(*) into v_loaded from public.spots
   where tier = 'small' and source = 'osm' and verified_at = ${sqlString(fetchedAt)}::timestamptz;
  if v_loaded < ${merged.length} then
    raise notice '小スポットは % / ${merged.length} 件。1〜${parts.length - 1} を実行してから、このファイルをもう一度実行してください', v_loaded;
    return;
  end if;
  update public.spots set is_active = false, updated_at = pg_catalog.now()
   where tier = 'small' and source = 'osm' and is_active
     and verified_at is distinct from ${sqlString(fetchedAt)}::timestamptz;
end;
$$;
`
    : ''
}commit;
`
  writeFileSync(join(migrationsDir, `010_small_spots_v2_data_${n}.sql`), sql)
})
console.log(`小スポット ${merged.length} 件（同じ名前の近い地物 ${picked.length - merged.length} 件をまとめた）、要確認 ${review.length} 件`)
console.log(`→ docs/spot-research/small-spots-summary.json、frontend/public/data/small-spots/（${cells.size} マス）、supabase/migrations/010_small_spots_v2_data_1〜${parts.length}.sql`)
