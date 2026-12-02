// 名前の一致が弱かった中・大スポット候補を、名前の一部で OSM からまとめて探す（Overpass への問い合わせは 1 回）。
// 結果は scripts/spots/.cache に残り、find-osm.mjs で検索できる。
// 使い方：node frontend/scripts/spots/fetch-name-search.mjs [--force]
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { overpass } from './overpass.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const matches = JSON.parse(readFileSync(join(root, 'docs', 'spot-research', 'osm-matches.json'), 'utf8'))

const PREFIX = /^(道の駅|愛媛県立|愛媛県|町立|市立|県立|今治市|松山市|東温市|西予市|宇和島市|大洲市|八幡浜市|伊予市|上島町|松前町|砥部町|内子町|伊方町|鬼北町|松野町|愛南町|四国中央市|新居浜市|西条市|久万高原町)/
const SUFFIX = /(周辺|の町並み|町並み|史跡公園|自然公園|ふれあいの森)$/
function stems(name) {
  if (!name) return []
  const base = name.normalize('NFKC').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s「」『』・]/g, '')
  const s = base.replace(PREFIX, '').replace(SUFFIX, '')
  const out = new Set([s])
  // 「〇〇の滝」「〇〇渓谷」などは、前の部分でも探す（OSM では「白猪滝」のような表記のことがある）
  const m = s.match(/^(.{2,6}?)(の滝|滝|渓谷|渓|峡|公園|海岸|ビーチ|温泉|神社|寺|港|岬|湖|ダム|館|城跡|城)$/)
  if (m) out.add(m[1])
  return [...out].filter((x) => x.length >= 2 && x.length <= 20)
}

const weak = matches.candidates.filter((c) => c.status !== 'excluded' && (c.spotMatches.length === 0 || c.spotMatches[0].score < 70))
const terms = new Set()
for (const c of weak) for (const n of [c.candidateName, c.officialName]) for (const s of stems(n)) terms.add(s)
// 正規表現の特別な文字を逃がす
const escaped = [...terms].map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
console.log(`名前の一致が弱い候補：${weak.length} 件、探す言葉：${escaped.length} 個`)

const query = `[out:json][timeout:900];
area["ISO3166-2"="JP-38"]->.a;
nwr(area.a)["name"~"${escaped.join('|')}"];
out center tags qt;`
const { data, fromCache, endpoint, fetchedAt } = await overpass('name-search', query, { force: process.argv.includes('--force') })
console.log(`OSM：${fromCache ? 'キャッシュ' : endpoint}（${fetchedAt}）、要素 ${data.elements.length} 件`)
