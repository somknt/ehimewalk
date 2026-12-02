// 中・大スポットの調査結果（docs/spot-research/raw）と OSM の座標（docs/spot-research/coords）をまとめ、
// 登録してよい候補（ready）・保留（hold）・除外（excluded）に分ける。ネットワークには接続しない。
//
// 出力
// - docs/spot-research/major-spots.json           すべての候補と判定・理由（人が確認する台帳）
// - docs/spot-research/spot-ids.json               スポット ID の割り当て（一度決めた ID は変えない）
// - docs/spot-research/REPORT.md                   市町ごとの件数・一覧・限定アイテムの一覧
// - supabase/migrations/009_major_spots_data.sql   ready の中・大スポットと限定アイテム（008 のあとに実行）
//
// 使い方：node frontend/scripts/spots/build-major-spots.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MUNICIPALITIES } from './overpass.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const researchDir = join(root, 'docs', 'spot-research')

/** 報酬の初期値（supabase の spot_reward_rules と同じ。ゲームバランスが決まったら両方を直す） */
const TIER_DEFAULTS = {
  large: { radiusM: 150, coins: 100, interval: 'once', rarity: 'SR' },
  medium: { radiusM: 100, coins: 30, interval: 'weekly', rarity: 'R' },
}

/** 既存のスポット（ID・座標・半径・限定アイテムを変えない）。調査の候補名 → 既存の spot_id */
const EXISTING = {
  '松山市|松山城': { spotId: 'matsuyama_castle', itemId: 'head_castle_kabuto', lat: 33.8456, lon: 132.7656, radiusM: 150 },
  '松山市|道後温泉本館': { spotId: 'dogo_onsen_honkan', itemId: 'top_onsen_yukata', lat: 33.852, lon: 132.7864, radiusM: 100 },
  '今治市|今治城': { spotId: 'imabari_castle', itemId: 'head_pirate_hat', lat: 34.0656, lon: 133.0054, radiusM: 150 },
  '伊予市|下灘駅': { spotId: 'shimonada_station', itemId: 'accessory_sunset_mantle', lat: 33.65523, lon: 132.58933, radiusM: 100 },
  '宇和島市|宇和島城': { spotId: 'uwajima_castle', itemId: 'top_samurai_armor', lat: 33.21948, lon: 132.56524, radiusM: 150 },
  '松山市|萬翠荘': { spotId: 'bansuisou', lat: 33.84247, lon: 132.7682, radiusM: 80 },
  '松山市|石手寺': { spotId: 'ishiteji', lat: 33.84677, lon: 132.79639, radiusM: 100 },
  '松山市|子規記念博物館': { spotId: 'shiki_museum', lat: 33.8497, lon: 132.78705, radiusM: 80 },
  '大洲市|大洲城': { spotId: 'ozu_castle', lat: 33.50955, lon: 132.54113, radiusM: 120 },
  '内子町|内子座': { spotId: 'uchikoza', lat: 33.55144, lon: 132.65017, radiusM: 80 },
  '今治市|糸山公園': { spotId: 'itoyama_park', lat: 34.11442, lon: 132.97632, radiusM: 150 },
  '新居浜市|マイントピア別子': { spotId: 'maintopia_besshi', lat: 33.9005, lon: 133.30935, radiusM: 150 },
  '砥部町|砥部焼伝統産業会館': { spotId: 'tobeyaki_kaikan', lat: 33.73909, lon: 132.79193, radiusM: 80 },
}

/**
 * 人の判断で決めたこと（調査の報告にもとづく）。hold は理由をつけて保留にする。
 * name を変えるものは、公式の名称に合わせる
 */
const DECISIONS = {
  '八幡浜市|八幡浜港': { hold: '道の駅 八幡浜みなっと（大）と同じ場所。みなっとにまとめる' },
  '伊方町|三崎港': { hold: '佐田岬はなはな（中）と同じチェックイン地点。はなはなにまとめる' },
  '久万高原町|姫鶴平': { hold: '四国カルスト（大）と同じチェックイン地点（姫鶴平キャンプ場）。四国カルストにまとめる' },
  '西条市|愛媛民藝館': { hold: '西条郷土博物館と 19m しか離れていない。郷土博物館にまとめる' },
  '大洲市|鹿野川湖': { hold: 'チェックイン地点（歌麿館）が湖から約1.8km。歌麿館を別に登録するため保留' },
  '大洲市|長浜大橋': { hold: '橋のたもとの見学者用駐車場が OSM にない。肱川あらし展望公園と同じ地点になるため保留' },
  '東温市|レスパスシティ': { hold: '民間の商業施設で、購入不要の共用広場が OSM で特定できない。施設側の了解も必要' },
  '松前町|エミフルMASAKI': { hold: '民間の商業施設。チェックイン地点（エミパーク）が公共の広場か確認し、施設側の了解を得てから登録する' },
  '松山市|圓光寺': { hold: '松山市の円光寺が OSM になく、蓮との関係も公式で確認できない（小スポット向きとの報告）' },
  '松前町|義農神社': { hold: '隣の義農公園が工事中（令和9年2月まで）。神社の参拝可否も未確認' },
  '鬼北町|節安ふれあいの森': { hold: '携帯電話の電波が入らず、営業期間も短い' },
  '内子町|小田深山渓谷': { hold: '渓谷が電波圏外で OSM に地点もない' },
  '西条市|休暇村瀬戸内東予': { hold: '宿泊施設。宿泊者以外のチェックインの扱いを決めてから' },
  '宇和島市|宇和島市立伊達博物館': { note: '2027年3月29日から約1年休館（改築）。休館中は is_active を false にする' },
  '松山市|松山神社': { name: '松山東照宮' },
  '松山市|松山市総合公園': { name: '松山総合公園' },
  '宇和島市|津島やすらぎの里': { name: '道の駅 津島熱田温泉' },
  '伊方町|道の駅 瀬戸農業公園': { name: '道の駅 佐田岬半島ミュージアム', hold: 'OSM の地物名（道の駅瀬戸町）と名称が違い、同じ施設か要確認' },
  '新居浜市|新居浜マリーナ': { name: 'マリンパーク新居浜' },
  '西条市|道の駅 小松オアシス': { hold: 'OSM の地物名（石鎚山ハイウェイオアシス）と名前が違い、同じ場所か要確認' },
  '八幡浜市|愛宕山公園': { hold: '公式の観光情報では西予市野村町の公園。どちらの市町の公園か要確認' },
  '久万高原町|石鎚山（土小屋）': { hold: '石鎚山（西条市・大）と重なる。土小屋の地点も OSM にない' },
  '松山市|道後温泉別館 飛鳥乃湯泉': { note: '道後温泉本館から約160m。半径を小さくして重ならないようにする' },
  '砥部町|えひめこどもの城': { note: '公式の所在地は松山市西野町。施設が市町の境にまたがるため、入口の位置を確かめて市町を決める（いまは OSM の区域の中心＝砥部町）' },
  '松山市|松山城': { note: '登録済みの地点は山頂の天守（半径150m）。調査ではふもとのロープウェイ東雲口駅を勧めている（proposedCheckin）' },
}

/** 名前・種類から分類（category）を決める。フィルターのまとまりは design.md を参照 */
/** 上から順に当てはめる（先に当たったものにする）。名前は表示名と依頼の候補名の両方を見る */
const CATEGORY_RULES = [
  ['michi_no_eki', /^道の駅|道の駅 |はなはな|きさいや広場/],
  ['onsen', /温泉|湯泉|の湯$|ぽっぽ|ゆらり/],
  ['museum', /美術館|ミュージアム|博物館|資料館|記念館|郷土館|考古|ギャラリー|歌麿館|学習センター|おさかな館|会館|陶芸|創作館|芳我/],
  ['culture', /劇場|交流館|こどもの城|座$/],
  ['historic_site', /萬翠荘|山荘|住宅|邸$|洋館|町並み|段畑|石垣の里|遺跡|史跡|赤煉瓦|開明学校|国安の郷|三津浜/],
  ['castle', /城$|城跡|城址/],
  ['shrine', /神社|東照宮/],
  ['temple', /寺$|札所|霊場/],
  ['shopping_street', /商店街|銀天街|横丁|通り$/],
  ['commercial', /MASAKI|レスパス|モール/],
  ['viewpoint', /展望|高原|カルスト/],
  ['landmark', /駅|港|列車|海道|橋$|闘牛場/],
  ['park', /公園|梅園|パーク|庭園|天赦園|南楽園|旅行村|動物園|ハイランド|ふれあいの里/],
  ['nature', /滝|渓|峡|山$|岬|湖|ダム|島$|海岸|ビーチ|浜$|海水浴|うちぬき|加茂川|海域|諏訪崎|森$/],
]
function categoryOf(...names) {
  for (const [category, pattern] of CATEGORY_RULES) if (names.some((n) => n && pattern.test(n))) return category
  return 'landmark'
}
/** 表示名：公式名が長い・複数の施設名を並べているときは、依頼の候補名を使う */
function displayName(raw) {
  const official = raw.officialName?.replace(/（[^）]*）/g, '').trim()
  if (official && official.length <= 18 && !/[／;]/.test(official)) return official
  return raw.candidateName
}
const KIND_OF = { shopping_street: 'shopping_street', commercial: 'shopping_street', museum: 'culture', culture: 'culture', shrine: 'culture', temple: 'culture', historic_site: 'culture', onsen: 'culture' }

/** 限定アイテムの名前から装備する場所を決める（既存の 8 か所。マント・リュックは体の後ろにも描くアクセサリー） */
function slotOf(itemName) {
  if (!itemName) return null
  if (/ペット/.test(itemName)) return 'pet'
  if (/背景/.test(itemName)) return 'background'
  if (/靴|サンダル|シューズ|ブーツ/.test(itemName)) return 'shoes'
  if (/帽|兜|冠|ヘルメット|カチューシャ|かんざし|髪飾り|ヘアアクセサリー|ハチマキ|ヘッドバンド|ベレー|キャップ|ゴーグル|笠|ハット/.test(itemName)) return 'head'
  if (/マント|リュック/.test(itemName)) return 'accessory'
  if (/衣装|服$|着物|浴衣|羽織|甲冑|ウェア|制服|法衣|白衣|裃|前掛け|エプロン|着ぐるみ|和装|ジャケット|パーカー|作務衣|法被/.test(itemName)) return 'top'
  if (/バッグ|ポシェット|バスケット|ペンダント|ネックレス|御守り|お守り|守り札|ブローチ|数珠|勾玉|アクセサリー|ランタン|扇子|チャーム|スコープ|遠眼鏡|バッジ|筆|スケッチ帳|蹄鉄|凧|杖|スカーフ|文具|タオル/.test(itemName)) return 'accessory'
  return 'top'
}
/** マント・リュック・バッグは体の後ろの絵（back）を持つ */
const hasBackLayer = (itemName) => /マント|リュック/.test(itemName ?? '')

const distanceM = (a, b) => {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))))
}
const muniByName = Object.fromEntries(MUNICIPALITIES.map((m) => [m.name, m]))

// ---- 読み込み ----
const rawFiles = readdirSync(join(researchDir, 'raw')).filter((f) => f.endsWith('.json')).sort()
const entries = []
for (const file of rawFiles) {
  const raw = JSON.parse(readFileSync(join(researchDir, 'raw', file), 'utf8'))
  const coords = JSON.parse(readFileSync(join(researchDir, 'coords', file), 'utf8'))
  if (raw.length !== coords.length) throw new Error(`${file}：raw と coords の件数が違います`)
  raw.forEach((r, i) => {
    const c = coords[i]
    if (c.candidateName !== r.candidateName) throw new Error(`${file}：${i} 番目の候補名が違います（${r.candidateName} / ${c.candidateName}）`)
    entries.push({ file, raw: r, coords: c })
  })
}

// ---- ID の割り当て（保存済みの ID は変えない） ----
const idsFile = join(researchDir, 'spot-ids.json')
const savedIds = existsSync(idsFile) ? JSON.parse(readFileSync(idsFile, 'utf8')) : {}
const usedIds = new Set(Object.values(savedIds))
function assignId(key, muniCode) {
  if (EXISTING[key]) return EXISTING[key].spotId
  if (savedIds[key]) return savedIds[key]
  for (let n = 1; ; n++) {
    const id = `ehime_${muniCode}_${String(n).padStart(2, '0')}`
    if (!usedIds.has(id)) {
      usedIds.add(id)
      savedIds[key] = id
      return id
    }
  }
}

// ---- 判定 ----
const spots = entries.map(({ file, raw, coords }) => {
  const key = `${raw.municipality}|${raw.candidateName}`
  const decision = DECISIONS[key] ?? {}
  // 市町は、チェックイン地点の OSM の判定 → 調査の actualMunicipality → 依頼の市町、の順
  const osmMuni = coords.checkin?.osmMunicipality && muniByName[coords.checkin.osmMunicipality] ? coords.checkin.osmMunicipality : null
  const muni = muniByName[osmMuni ?? raw.municipality]
  const reasons = []
  let status = 'ready'
  if (raw.status === 'excluded' || raw.operatingStatus === 'closed') {
    status = 'excluded'
    reasons.push(`閉館・休館：${raw.operatingNote ?? raw.notes ?? ''}`.slice(0, 160))
  }
  if (status === 'ready' && raw.status === 'unverified') {
    status = 'hold'
    reasons.push('公式の情報源で確認できていない')
  }
  const existingSpot = EXISTING[key]
  // 既存のスポットは、登録済みの座標をそのまま使う（座標の見直しは別に提案する）
  if (status === 'ready' && !existingSpot && (!coords.checkin || !['high', 'medium'].includes(coords.confidence))) {
    status = 'hold'
    reasons.push(coords.checkin ? `チェックイン地点の確からしさが低い（${coords.confidence}）` : 'OSM で安全なチェックイン地点を特定できない（現地確認が必要）')
  }
  if (status === 'ready' && decision.hold) {
    status = 'hold'
    reasons.push(decision.hold)
  }
  if (status === 'ready' && raw.status === 'partially_verified') reasons.push('所在地か営業状況の一部が公式で未確認')
  if (osmMuni && osmMuni !== raw.municipality) reasons.push(`市町を ${raw.municipality} → ${osmMuni} に修正（チェックイン地点の行政区域）`)
  if (decision.note) reasons.push(decision.note)
  const existing = EXISTING[key]
  const tier = raw.proposedTier === 'large' ? 'large' : 'medium'
  const itemName = raw.proposedItem ?? null
  if (status === 'ready' && !existing?.itemId && !itemName) {
    status = 'hold'
    reasons.push('限定アイテムの案がない')
  }
  return {
    key,
    file,
    spotId: assignId(key, muni.code),
    existing: Boolean(existing),
    status,
    reasons,
    name: decision.name ?? displayName(raw),
    candidateName: raw.candidateName,
    tier,
    category: categoryOf(decision.name ?? displayName(raw), raw.candidateName),
    municipality: muni.name,
    municipalityCode: muni.code,
    region: muni.region,
    checkin: existingSpot
      ? { lat: existingSpot.lat, lon: existingSpot.lon, osmId: null, osmName: null, basis: '登録済みの座標（変えない）' }
      : coords.checkin
        ? { lat: coords.checkin.lat, lon: coords.checkin.lon, osmId: coords.checkin.osmId, osmName: coords.checkin.name, basis: coords.checkin.basis ?? null }
        : null,
    proposedCheckin: existingSpot && coords.checkin ? { lat: coords.checkin.lat, lon: coords.checkin.lon, osmId: coords.checkin.osmId, osmName: coords.checkin.name } : null,
    spotFeature: coords.spot ? { lat: coords.spot.lat, lon: coords.spot.lon, osmId: coords.spot.osmId, osmName: coords.spot.name } : null,
    coordConfidence: coords.confidence,
    coordNote: coords.note,
    research: {
      status: raw.status,
      operatingStatus: raw.operatingStatus,
      operatingNote: raw.operatingNote,
      address: raw.address,
      sources: raw.officialSources ?? [],
      safetyNotes: raw.safetyNotes,
      checkinPointNote: raw.checkinPointNote,
      notes: raw.notes,
      fromUserList: raw.fromUserList,
    },
    description: raw.descriptionFacts,
    regionalFeature: raw.regionalFeature,
    radiusM: existingSpot?.radiusM ?? TIER_DEFAULTS[tier].radiusM,
    item: existing?.itemId
      ? { itemId: existing.itemId, existing: true, proposedName: itemName }
      : itemName
        ? { itemId: null, name: itemName, slot: slotOf(itemName), backLayer: hasBackLayer(itemName), rarity: TIER_DEFAULTS[tier].rarity }
        : null,
  }
})

// ---- 近すぎるスポット：チェックインの範囲が重ならないよう、半径を小さくする（40m 未満になるなら保留） ----
const ready = spots.filter((s) => s.status === 'ready')
for (let i = 0; i < ready.length; i++) {
  for (let j = i + 1; j < ready.length; j++) {
    const a = ready[i]
    const b = ready[j]
    const d = distanceM(a.checkin, b.checkin)
    if (d >= a.radiusM + b.radiusM || (a.existing && b.existing)) continue
    const half = Math.floor(d / 2)
    if (half < 40) {
      // 大スポット・既存スポットを優先し、もう一方を保留にする
      const loser = a.existing || (a.tier === 'large' && b.tier !== 'large') ? b : a
      if (loser.status === 'ready') {
        loser.status = 'hold'
        loser.reasons.push(`${(loser === a ? b : a).name} と ${d}m しか離れていない（チェックインの範囲が重なる）`)
      }
      continue
    }
    for (const s of [a, b]) {
      if (!s.existing && s.radiusM > half) {
        s.reasons.push(`${(s === a ? b : a).name} と ${d}m のため、半径を ${s.radiusM}m → ${half}m にした`)
        s.radiusM = half
      }
    }
  }
}

// ---- 限定アイテムの ID（スポット ID から作る。既存のアイテムはそのまま） ----
/** 愛媛を代表する大スポットの限定アイテムは SSR（2026-12-02 決定。011 と同じ） */
const SSR_SPOTS = new Set(['石鎚山', '四国カルスト', '来島海峡大橋'])
for (const s of spots) {
  if (s.item && !s.item.existing) {
    s.item.itemId = `${s.item.slot}_${s.spotId}`
    if (s.tier === 'large' && SSR_SPOTS.has(s.name)) s.item.rarity = 'SSR'
  }
}

writeFileSync(idsFile, JSON.stringify(Object.fromEntries(Object.entries(savedIds).sort()), null, 1))
const generatedAt = new Date().toISOString()
writeFileSync(join(researchDir, 'major-spots.json'), JSON.stringify({ generatedAt, osm: 'OpenStreetMap contributors (ODbL)', spots }, null, 1))

// ---- 報告書（Markdown） ----
const count = (list, pred) => list.filter(pred).length
const lines = []
lines.push('# 中・大スポット候補の調査結果', '')
lines.push(`作成：${generatedAt}（\`node frontend/scripts/spots/build-major-spots.mjs\` で作り直せる）`, '')
lines.push('- **ready**：公式の情報源で確認でき、OSM で安全なチェックイン地点の候補が見つかったもの。`009_major_spots_data.sql` に入る')
lines.push('- **hold**：保留。理由の欄を解決したら ready になる')
lines.push('- **excluded**：閉館・長期休館などで、いまは登録しない')
lines.push('- 座標はすべて OpenStreetMap の地物から写したもの（© OpenStreetMap contributors）。建物や区域の中心のことが多く、**入口前の正確な位置は現地確認が必要**', '')
lines.push('## 市町ごとの件数', '')
lines.push('| 地方 | 市町 | 大 ready | 中 ready | hold | excluded | 合計 |', '|---|---|---:|---:|---:|---:|---:|')
for (const m of MUNICIPALITIES) {
  const list = spots.filter((s) => s.municipalityCode === m.code)
  lines.push(`| ${m.region} | ${m.name} | ${count(list, (s) => s.status === 'ready' && s.tier === 'large')} | ${count(list, (s) => s.status === 'ready' && s.tier === 'medium')} | ${count(list, (s) => s.status === 'hold')} | ${count(list, (s) => s.status === 'excluded')} | ${list.length} |`)
}
lines.push(`| | **合計** | **${count(spots, (s) => s.status === 'ready' && s.tier === 'large')}** | **${count(spots, (s) => s.status === 'ready' && s.tier === 'medium')}** | **${count(spots, (s) => s.status === 'hold')}** | **${count(spots, (s) => s.status === 'excluded')}** | **${spots.length}** |`, '')
for (const m of MUNICIPALITIES) {
  const list = spots.filter((s) => s.municipalityCode === m.code)
  if (list.length === 0) continue
  lines.push(`## ${m.name}（${m.region}）`, '')
  lines.push('| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |', '|---|---|---|---|---|---|---:|---|---|')
  for (const s of list.sort((a, b) => ['ready', 'hold', 'excluded'].indexOf(a.status) - ['ready', 'hold', 'excluded'].indexOf(b.status) || (a.tier === 'large' ? -1 : 1))) {
    const item = s.item ? (s.item.existing ? `${s.item.itemId}（既存）` : `${s.item.name}（${s.item.slot}・${s.item.rarity}）`) : '―'
    const memo = s.reasons.join(' / ').replace(/\|/g, '｜')
    lines.push(`| ${s.status} | ${s.tier === 'large' ? '大' : '中'} | ${s.name}${s.research.fromUserList ? '' : '（追加候補）'} | \`${s.spotId}\` | ${s.research.status} | ${s.checkin ? `${s.coordConfidence}` : 'なし'} | ${s.radiusM} | ${item} | ${memo} |`)
  }
  lines.push('')
}
writeFileSync(join(researchDir, 'REPORT.md'), lines.join('\n'))

// ---- マイグレーション SQL（ready だけ） ----
const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const readyNew = spots.filter((s) => s.status === 'ready')
const newItems = readyNew.filter((s) => s.item && !s.item.existing)
let sortOrder = 200
const sql = []
sql.push(`-- =============================================================================
-- EhimeWalk：009 中・大スポット（愛媛県 20 市町）と限定アイテム。008 のあとに実行する。何回実行してもよい
-- frontend/scripts/spots/build-major-spots.mjs が作ったファイル（手で直さない）。${generatedAt}
-- - 中・大スポット ${readyNew.length} 件（うち既存 ${readyNew.filter((s) => s.existing).length} 件は ID・座標・半径・限定アイテムを変えず、ランクと分類だけを更新）
-- - 限定アイテム ${newItems.length} 件（acquisition = 'spot'。通常ガチャには出ない。絵は仮。frontend の items に同じ ID を足す）
-- - 座標：© OpenStreetMap contributors（ODbL）。説明は公式情報を要約したもの（docs/spot-research）
-- - 閉館・長期休館のスポットは is_active = false にする（訪問の記録・持っているアイテムは消さない）
-- =============================================================================

begin;
`)
if (newItems.length > 0) {
  sql.push(`insert into public.items (item_id, name, slot, rarity, acquisition, starter_choice, is_default_starter, sort_order) values`)
  sql.push(
    newItems
      .map((s, i) => `  (${q(s.item.itemId)}, ${q(s.item.name)}, '${s.item.slot}', '${s.item.rarity}', 'spot', null, false, ${100 + i})`)
      .join(',\n') + `\non conflict (item_id) do update set name = excluded.name, slot = excluded.slot, rarity = excluded.rarity,\n  acquisition = excluded.acquisition, sort_order = excluded.sort_order;\n`,
  )
}
const fresh = readyNew.filter((s) => !s.existing)
if (fresh.length > 0) {
  sql.push(`insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, sort_order, tier, category, coin_reward, reward_interval,
                          description, source, source_id, source_url, verified_at, is_active) values`)
  sql.push(
    fresh
      .map((s) => {
        const src = s.research.sources[0]?.url ?? null
        return `  (${q(s.spotId)}, ${q(s.name)}, '38', '${s.municipalityCode}', ${q(s.municipality)}, ${q(s.region)}, ${s.checkin.lat}, ${s.checkin.lon}, ${s.radiusM}, '${KIND_OF[s.category] ?? 'landmark'}', '{}', ${q(s.item?.itemId)}, ${sortOrder++}, '${s.tier}', '${s.category}', null, null, ${q(s.description)}, 'research', ${q(s.checkin.osmId)}, ${q(src)}, ${q(generatedAt)}, true)`
      })
      .join(',\n') +
      `\non conflict (spot_id) do update set
  name = excluded.name, municipality_code = excluded.municipality_code, municipality = excluded.municipality, region = excluded.region,
  latitude = excluded.latitude, longitude = excluded.longitude, checkin_radius_m = excluded.checkin_radius_m, kind = excluded.kind,
  reward_item_id = excluded.reward_item_id, tier = excluded.tier, category = excluded.category, description = excluded.description,
  source = excluded.source, source_id = excluded.source_id, source_url = excluded.source_url, verified_at = excluded.verified_at,
  is_active = excluded.is_active, updated_at = pg_catalog.now();\n`,
  )
}
// 既存のスポット：ランク・分類・地方・説明・情報源だけを更新する（中から大に上がるものは限定アイテムを付ける）
for (const s of readyNew.filter((x) => x.existing)) {
  const item = s.item?.existing ? null : s.item?.itemId
  sql.push(
    `update public.spots set tier = '${s.tier}', category = '${s.category}', region = ${q(s.region)}, description = coalesce(description, ${q(s.description)}),` +
      ` source_url = coalesce(source_url, ${q(s.research.sources[0]?.url ?? null)}), verified_at = ${q(generatedAt)}${item ? `, reward_item_id = coalesce(reward_item_id, ${q(item)})` : ''}, is_active = true, updated_at = pg_catalog.now() where spot_id = ${q(s.spotId)};`,
  )
}
for (const s of spots.filter((x) => x.existing && x.status === 'excluded')) {
  sql.push(`update public.spots set is_active = false, updated_at = pg_catalog.now() where spot_id = ${q(s.spotId)}; -- ${s.reasons[0] ?? ''}`.slice(0, 400))
}
sql.push('commit;\n')
writeFileSync(join(root, 'supabase', 'migrations', '009_major_spots_data.sql'), sql.join('\n'))

// ---- フロントエンドのデータ（frontend/src/data/generated）。手で直さない ----
const TAGS_BY_CATEGORY = {
  castle: ['歴史', '城'],
  temple: ['歴史', '寺', '文化'],
  shrine: ['歴史', '神社', '文化'],
  museum: ['文化'],
  historic_site: ['歴史', '文化'],
  culture: ['文化'],
  onsen: ['温泉'],
  park: ['自然', '公園'],
  nature: ['自然', '絶景'],
  viewpoint: ['絶景', '自然'],
  michi_no_eki: ['グルメ', '特産品'],
  shopping_street: ['グルメ', '街歩き'],
  commercial: ['街歩き'],
  landmark: ['観光'],
}
const tagsOf = (s) => {
  const tags = new Set(TAGS_BY_CATEGORY[s.category] ?? ['観光'])
  if (/海|浜|島|港|岬|瀬戸内|灘|湾/.test(`${s.name}${s.description ?? ''}`)) tags.add('海')
  return [...tags]
}
const genDir = join(root, 'frontend', 'src', 'data', 'generated')
const header = `// build-major-spots.mjs が docs/spot-research から作ったファイル（手で直さない）。${generatedAt}\n// 座標：© OpenStreetMap contributors（ODbL）。説明は公式情報を要約したもの\n`
const frontSpots = readyNew
  .filter((s) => !s.existing)
  .map((s) => ({
    spotId: s.spotId,
    name: s.name,
    prefectureCode: '38',
    municipalityCode: s.municipalityCode,
    municipality: s.municipality,
    region: s.region,
    address: s.research.address ?? s.municipality,
    latitude: s.checkin.lat,
    longitude: s.checkin.lon,
    checkinRadiusM: s.radiusM,
    tier: s.tier,
    category: s.category,
    kind: KIND_OF[s.category] ?? 'landmark',
    tags: tagsOf(s),
    description: s.description,
    guide: s.regionalFeature ? { culture: s.regionalFeature } : {},
    rewardItemId: s.item?.itemId ?? null,
    nearbySpotIds: [],
    sources: s.research.sources.slice(0, 3).map((x) => ({ label: x.label, url: x.url })),
  }))
const existingUpdates = Object.fromEntries(
  spots
    .filter((s) => s.existing)
    .map((s) => [
      s.spotId,
      {
        tier: s.tier,
        category: s.category,
        region: s.region,
        ...(s.item && !s.item.existing ? { rewardItemId: s.item.itemId } : {}),
        ...(s.status === 'excluded' ? { isActive: false } : {}),
      },
    ]),
)
writeFileSync(
  join(genDir, 'majorSpots.ts'),
  `${header}import type { TouristSpot } from '../../domain/types'\n\n` +
    `/** 中・大スポット（20 市町。既存の 13 か所を除く） */\nexport const GENERATED_SPOTS: readonly TouristSpot[] = ${JSON.stringify(frontSpots, null, 1)}\n\n` +
    `/** 既存のスポットの更新（ランク・分類・限定アイテム・休館） */\nexport const EXISTING_SPOT_UPDATES: Readonly<Record<string, Partial<TouristSpot>>> = ${JSON.stringify(existingUpdates, null, 1)}\n`,
)
const frontItems = readyNew
  .filter((s) => s.item && !s.item.existing)
  .map((s) => ({
    itemId: s.item.itemId,
    name: s.item.name,
    category: s.item.slot,
    rarity: s.item.rarity,
    spotId: s.spotId,
    spotTier: s.tier,
    backLayer: s.item.backLayer,
    description: s.regionalFeature ? `${s.name}：${s.regionalFeature}` : `${s.name}を訪れた記念の品。`,
  }))
writeFileSync(
  join(genDir, 'spotItems.ts'),
  `${header}import type { EquipSlot, Rarity } from '../../domain/types'\n\n` +
    `export interface SpotItemSeed {\n  itemId: string\n  name: string\n  category: EquipSlot\n  rarity: Rarity\n  spotId: string\n  spotTier: 'large' | 'medium'\n  /** マント・リュック：体の後ろにも描く */\n  backLayer: boolean\n  description: string\n}\n\n` +
    `/** 中・大スポットの限定アイテム（絵は仮。data/items.ts で仮の絵を付ける） */\nexport const SPOT_ITEM_SEEDS: readonly SpotItemSeed[] = ${JSON.stringify(frontItems, null, 1)}\n`,
)

console.log(`候補 ${spots.length} 件：ready ${readyNew.length}（大 ${count(readyNew, (s) => s.tier === 'large')}・中 ${count(readyNew, (s) => s.tier === 'medium')}）、hold ${count(spots, (s) => s.status === 'hold')}、excluded ${count(spots, (s) => s.status === 'excluded')}`)
console.log(`新しい限定アイテム ${newItems.length} 件 → docs/spot-research/REPORT.md、supabase/migrations/009_major_spots_data.sql`)
