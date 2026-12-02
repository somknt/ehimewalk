// 保存済みの OSM データ（scripts/spots/.cache）から、名前で地物を探す。ネットワークには接続しない。
// 使い方：node frontend/scripts/spots/find-osm.mjs "<名前の正規表現>" [市町名] [--near=緯度,経度,半径m]
// 例：node frontend/scripts/spots/find-osm.mjs "下灘" 伊予市
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CACHE_DIR, loadMunicipalityLocator } from './overpass.mjs'

const [pattern, muniFilter] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const nearArg = process.argv.find((a) => a.startsWith('--near='))
if (!pattern) {
  console.error('使い方：node frontend/scripts/spots/find-osm.mjs "<名前の正規表現>" [市町名] [--near=緯度,経度,半径m]')
  process.exit(1)
}
const regex = new RegExp(pattern)
const near = nearArg ? nearArg.slice(7).split(',').map(Number) : null
const distance = (lat1, lon1, lat2, lon2) => {
  const r = Math.PI / 180
  const h = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)))
}
const locator = await loadMunicipalityLocator()
const seen = new Set()
const rows = []
for (const file of readdirSync(CACHE_DIR).filter((f) => f.endsWith('.json') && !f.startsWith('municipality-boundaries'))) {
  const { data } = JSON.parse(readFileSync(join(CACHE_DIR, file), 'utf8'))
  for (const el of data.elements ?? []) {
    const id = `${el.type}/${el.id}`
    if (seen.has(id) || !el.tags?.name) continue
    const names = [el.tags.name, el.tags.alt_name, el.tags.official_name, el.tags['name:ja']].filter(Boolean)
    if (!names.some((n) => regex.test(n))) continue
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    if (lat == null || lon == null) continue
    const muni = locator.locate(lat, lon)
    if (muniFilter && muni?.name !== muniFilter) continue
    const d = near ? distance(near[0], near[1], lat, lon) : null
    if (near && d > near[2]) continue
    seen.add(id)
    const kinds = ['tourism', 'historic', 'leisure', 'natural', 'amenity', 'man_made', 'railway', 'aerialway', 'highway', 'shop', 'building', 'landuse', 'water', 'place', 'religion', 'public_transport']
    rows.push({
      id,
      name: el.tags.name,
      municipality: muni?.name ?? '（県外・境界外）',
      lat: Math.round(lat * 1e6) / 1e6,
      lon: Math.round(lon * 1e6) / 1e6,
      tags: kinds.filter((k) => el.tags[k]).map((k) => `${k}=${el.tags[k]}`).join(' '),
      ...(d !== null ? { distanceM: d } : {}),
    })
  }
}
rows.sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0) || a.name.localeCompare(b.name, 'ja'))
for (const r of rows.slice(0, 40)) {
  console.log([r.id, r.name, r.municipality, `${r.lat},${r.lon}`, r.tags, r.distanceM !== undefined ? `${r.distanceM}m` : ''].join('\t'))
}
if (rows.length > 40) console.log(`…ほか ${rows.length - 40} 件`)
if (rows.length === 0) console.log('見つかりませんでした')
