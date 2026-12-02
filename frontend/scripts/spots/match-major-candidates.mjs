// 中・大スポット候補（docs/spot-research/raw/*.json）に、OpenStreetMap の座標の候補を付ける。
// - Overpass への問い合わせは、地物 1 回と市町の境界 1 回（観光・歴史・公園・自然・寺社・駅・道の駅などの名前付きの地物を取り、
//   市町は境界で判定する）。どちらも 7 日間は .cache を使う
// - 結果は docs/spot-research/osm-matches.json に書く。座標を決めるのは人の確認のあと（このスクリプトは候補を並べるだけ）
// 使い方：node frontend/scripts/spots/match-major-candidates.mjs [--force]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMunicipalityLocator, MUNICIPALITIES, overpass } from './overpass.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const rawDir = join(root, 'docs', 'spot-research', 'raw')

const QUERY = `[out:json][timeout:600];
area["ISO3166-2"="JP-38"]->.a;
(
  nwr(area.a)["tourism"]["name"];
  nwr(area.a)["historic"]["name"];
  nwr(area.a)["leisure"~"^(park|garden|nature_reserve|beach_resort|stadium|sports_centre|marina|resort)$"]["name"];
  nwr(area.a)["natural"~"^(peak|waterfall|beach|cape|valley|cave_entrance|bay|spring|hot_spring|gorge)$"]["name"];
  nwr(area.a)["amenity"~"^(place_of_worship|marketplace|theatre|arts_centre|ferry_terminal|public_bath|community_centre|library)$"]["name"];
  nwr(area.a)["man_made"~"^(lighthouse|tower|pier)$"]["name"];
  nwr(area.a)["railway"~"^(station|halt|tram_stop)$"]["name"];
  nwr(area.a)["aerialway"="station"]["name"];
  nwr(area.a)["highway"~"^(services|rest_area)$"]["name"];
  nwr(area.a)["shop"~"^(mall|department_store)$"]["name"];
  nwr(area.a)["water"~"^(reservoir|lake)$"]["name"];
  nwr(area.a)["place"~"^(island|islet)$"]["name"];
);
out center tags qt;`

/** 名前を比べやすくする（空白・記号・よくある接頭語を除く） */
function normalize(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[\s・･「」『』、。,.\-－ー―〜~]/g, '')
    .replace(/^(道の駅|愛媛県立|愛媛県|今治市|松山市|四国中央市|新居浜市|西条市|宇和島市|大洲市|八幡浜市|西予市|伊予市|東温市|上島町|久万高原町|松前町|砥部町|内子町|伊方町|鬼北町|松野町|愛南町|町立|市立|県立)/, '')
    .replace(/圓/g, '円')
    .replace(/[館]$/, '館')
    .toLowerCase()
}

/** 調査メモの中の施設名らしい言葉（チェックイン地点の候補） */
function placeHints(text) {
  if (!text) return []
  const hints = new Set()
  for (const m of text.matchAll(/[「『]([^」』]{2,30})[」』]/g)) hints.add(m[1])
  const facility = /([\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}ーA-Za-z0-9・]{1,20}?(駅舎|駅|資料館|美術館|博物館|記念館|交流館|会館|案内所|待合所|センター|展望台|展望所|展望館|公園|広場|荘|茶屋|港|公民館|ターミナル|館|寺|神社))/gu
  for (const m of text.matchAll(facility)) if (m[1].length >= 3) hints.add(m[1])
  return [...hints].slice(0, 6)
}

function summarizeTags(tags) {
  const keys = ['tourism', 'historic', 'leisure', 'natural', 'amenity', 'man_made', 'railway', 'aerialway', 'highway', 'shop', 'landuse', 'water', 'place', 'religion', 'bridge']
  return keys.filter((k) => tags[k]).map((k) => `${k}=${tags[k]}`).join(' ')
}

function score(candidateNorm, featureNorm) {
  if (!candidateNorm || !featureNorm) return 0
  if (candidateNorm === featureNorm) return 100
  if (featureNorm.includes(candidateNorm)) return 80 - Math.min(30, featureNorm.length - candidateNorm.length)
  if (candidateNorm.includes(featureNorm) && featureNorm.length >= 3) return 60 - Math.min(30, candidateNorm.length - featureNorm.length)
  return 0
}

const { data, fromCache, endpoint, fetchedAt } = await overpass('major-candidates', QUERY, { force: process.argv.includes('--force') })
console.log(`OSM：${fromCache ? 'キャッシュ' : endpoint}（${fetchedAt}）、要素 ${data.elements.length} 件`)

const locator = await loadMunicipalityLocator({ force: process.argv.includes('--force') })
const features = []
for (const el of data.elements) {
  const lat = el.lat ?? el.center?.lat
  const lon = el.lon ?? el.center?.lon
  if (lat == null || lon == null || !el.tags?.name) continue
  const current = locator.locate(lat, lon)
  if (!current) continue
  features.push({
    osmId: `${el.type}/${el.id}`,
    name: el.tags.name,
    norm: normalize(el.tags.name),
    altNorms: ['alt_name', 'official_name', 'short_name', 'name:ja'].map((k) => normalize(el.tags[k])).filter(Boolean),
    municipality: current.name,
    municipalityCode: current.code,
    lat: Math.round(lat * 1e6) / 1e6,
    lon: Math.round(lon * 1e6) / 1e6,
    tags: summarizeTags(el.tags),
  })
}
console.log(`市町に割り当てた地物：${features.length} 件`)

function bestMatches(names, municipalities, limit = 5) {
  const norms = [...new Set(names.map(normalize).filter((n) => n.length >= 2))]
  const results = new Map()
  for (const f of features) {
    let s = 0
    for (const n of norms) for (const fn of [f.norm, ...f.altNorms]) s = Math.max(s, score(n, fn))
    if (s === 0) continue
    if (!municipalities.includes(f.municipality)) s -= 40
    if (s <= 20) continue
    const prev = results.get(f.osmId)
    if (!prev || prev.score < s) results.set(f.osmId, { ...f, score: s })
  }
  return [...results.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ norm: _norm, altNorms: _altNorms, ...rest }) => rest)
}

const report = []
for (const file of readdirSync(rawDir).filter((f) => f.endsWith('.json')).sort()) {
  const entries = JSON.parse(readFileSync(join(rawDir, file), 'utf8'))
  for (const entry of entries) {
    const munis = [entry.municipality, ...(MUNICIPALITIES.map((m) => m.name).filter((n) => String(entry.actualMunicipality ?? '').includes(n)))]
    const nameCandidates = [entry.candidateName, entry.officialName].filter(Boolean)
    const hints = placeHints(entry.checkinPointNote)
    report.push({
      file,
      municipality: entry.municipality,
      candidateName: entry.candidateName,
      officialName: entry.officialName,
      proposedTier: entry.proposedTier,
      status: entry.status,
      checkinPointNote: entry.checkinPointNote,
      spotMatches: bestMatches(nameCandidates, munis),
      checkinHints: hints,
      checkinMatches: hints.length ? bestMatches(hints, munis, 4) : [],
    })
  }
}
const out = join(root, 'docs', 'spot-research', 'osm-matches.json')
writeFileSync(out, JSON.stringify({ source: 'OpenStreetMap contributors (ODbL)', endpoint, fetchedAt, municipalities: MUNICIPALITIES.length, candidates: report }, null, 1))
const matched = report.filter((r) => r.spotMatches.length > 0).length
console.log(`候補 ${report.length} 件のうち、OSM に名前の合う地物があったもの：${matched} 件 → ${out}`)
