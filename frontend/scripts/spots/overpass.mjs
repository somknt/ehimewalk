// OpenStreetMap の Overpass API を呼ぶ共通の処理（データづくりのスクリプト専用。アプリの実行中には使わない）。
// 利用規約を守るため：
// - 1 回の実行で送る問い合わせは 1 回だけ。結果は scripts/spots/.cache に保存し、7 日以内なら問い合わせずに使う（--force で取り直す）
// - 送信元が分かる User-Agent を付ける
// - 主のサーバー（overpass-api.de）が使えないときだけ、別のサーバーを使う
// https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const CACHE_DIR = join(here, '.cache')
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
const USER_AGENT = 'EhimeWalk-data-build/1.0 (+https://github.com/somknt/ehimewalk)'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

/** 愛媛県の 20 市町（全国地方公共団体コード。OSM の ref は検査数字つきの 6 桁） */
export const MUNICIPALITIES = [
  { code: '38201', name: '松山市', region: '中予' },
  { code: '38202', name: '今治市', region: '東予' },
  { code: '38203', name: '宇和島市', region: '南予' },
  { code: '38204', name: '八幡浜市', region: '南予' },
  { code: '38205', name: '新居浜市', region: '東予' },
  { code: '38206', name: '西条市', region: '東予' },
  { code: '38207', name: '大洲市', region: '南予' },
  { code: '38210', name: '伊予市', region: '中予' },
  { code: '38213', name: '四国中央市', region: '東予' },
  { code: '38214', name: '西予市', region: '南予' },
  { code: '38215', name: '東温市', region: '中予' },
  { code: '38356', name: '上島町', region: '東予' },
  { code: '38386', name: '久万高原町', region: '中予' },
  { code: '38401', name: '松前町', region: '中予' },
  { code: '38402', name: '砥部町', region: '中予' },
  { code: '38422', name: '内子町', region: '南予' },
  { code: '38442', name: '伊方町', region: '南予' },
  { code: '38484', name: '松野町', region: '南予' },
  { code: '38488', name: '鬼北町', region: '南予' },
  { code: '38506', name: '愛南町', region: '南予' },
]
export const municipalityByRef = (ref) => MUNICIPALITIES.find((m) => ref && String(ref).startsWith(m.code)) ?? null

const BOUNDARY_QUERY = `[out:json][timeout:300];
area["ISO3166-2"="JP-38"]->.pref;
rel(area.pref)["boundary"="administrative"]["admin_level"="7"];
out geom;`

/**
 * 20 市町の境界（OSM の行政区域）を取り、点がどの市町にあるかを返す関数を作る。
 * 境界の線をつなぎ合わせず、すべての線分との交差の回数（偶奇）で内側かを判定する（飛び地・島も扱える）
 */
export async function loadMunicipalityLocator({ force = false } = {}) {
  const { data, fromCache, fetchedAt } = await overpass('municipality-boundaries', BOUNDARY_QUERY, { force })
  const areas = []
  for (const rel of data.elements) {
    const muni = municipalityByRef(rel.tags?.ref)
    if (!muni) continue
    const segments = []
    let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180
    for (const member of rel.members ?? []) {
      if (member.type !== 'way' || !member.geometry || (member.role !== 'outer' && member.role !== 'inner')) continue
      const g = member.geometry
      for (let i = 1; i < g.length; i++) {
        segments.push([g[i - 1].lat, g[i - 1].lon, g[i].lat, g[i].lon])
        minLat = Math.min(minLat, g[i].lat); maxLat = Math.max(maxLat, g[i].lat)
        minLon = Math.min(minLon, g[i].lon); maxLon = Math.max(maxLon, g[i].lon)
      }
    }
    areas.push({ ...muni, segments, bbox: [minLat, minLon, maxLat, maxLon] })
  }
  if (areas.length !== MUNICIPALITIES.length) {
    throw new Error(`市町の境界が ${areas.length} 件しか取れませんでした（20 件のはず）`)
  }
  const inside = (area, lat, lon) => {
    const [a, b, c, d] = area.bbox
    if (lat < a || lat > c || lon < b || lon > d) return false
    let crossings = 0
    for (const [y1, x1, y2, x2] of area.segments) {
      if ((y1 > lat) !== (y2 > lat) && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) crossings++
    }
    return crossings % 2 === 1
  }
  return {
    fetchedAt,
    fromCache,
    /** 点がある市町（県外・境界の外なら null） */
    locate(lat, lon) {
      for (const area of areas) if (inside(area, lat, lon)) return { code: area.code, name: area.name, region: area.region }
      return null
    },
  }
}

/**
 * Overpass に 1 回だけ問い合わせる（同じ問い合わせの結果が 7 日以内に保存されていれば、それを返す）
 * @returns {{ data: any, fromCache: boolean, endpoint: string | null, fetchedAt: string }}
 */
export async function overpass(name, query, { force = false, timeoutMs = 900_000 } = {}) {
  mkdirSync(CACHE_DIR, { recursive: true })
  const hash = createHash('sha256').update(query).digest('hex').slice(0, 12)
  const file = join(CACHE_DIR, `${name}-${hash}.json`)
  if (!force && existsSync(file) && Date.now() - statSync(file).mtimeMs < MAX_AGE_MS) {
    const cached = JSON.parse(readFileSync(file, 'utf8'))
    return { data: cached.data, fromCache: true, endpoint: cached.endpoint, fetchedAt: cached.fetchedAt }
  }
  let lastError = null
  for (const endpoint of ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json', 'User-Agent': USER_AGENT },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      if (data.remark && /error|timed out|out of memory/i.test(data.remark)) throw new Error(data.remark)
      const fetchedAt = new Date().toISOString()
      writeFileSync(file, JSON.stringify({ endpoint, fetchedAt, query, data }))
      return { data, fromCache: false, endpoint, fetchedAt }
    } catch (error) {
      lastError = error
      console.warn(`${endpoint} に問い合わせできませんでした：${error.message}`)
    }
  }
  throw lastError ?? new Error('Overpass に問い合わせできませんでした')
}
