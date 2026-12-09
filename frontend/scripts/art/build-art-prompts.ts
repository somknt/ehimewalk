// ドット絵（GPT の画像生成）に送るプロンプトと、添付する見本の画像を、アプリのデータから作る。
//   npx jiti scripts/art/build-art-prompts.ts   （frontend で実行）
// 考え方：キャラクター（体・顔）はいまのドット絵のまま。髪と装備だけを、いまの 2 倍の細かさのマスで描き直してもらう
// 出力（docs/art/）：
//   README.md                  … 進め方・枚数・重ね方（最初に読む）
//   1-hair.md など              … 種類ごとのプロンプト。1 つ送れば 1 枚描けるように、画風と決まりを毎回入れる
//   reference/*.png            … 添付する見本（いまのキャラクターを 1024×1536 に拡大したもの）
//   art-manifest.json          … 作る画像の一覧（ファイル名・重ね方）。あとで画面に組み込むときに使う
// アイテムを足したり名前を変えたりしたら、もう一度実行する（手で直さない）
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import type { PixelLayer } from '../../src/components/PixelArt'
import { ITEMS, STARTER_EQUIPMENT, type ItemMaster } from '../../src/data/items'
import { getSpot } from '../../src/data/spots'
import type { Appearance, Character, EquipSlot, GenderId, Rarity } from '../../src/domain/types'
import { buildCharacterLayers } from '../../src/features/character/characterLayers'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH, GENDERS, HAIR_COLORS, HAIR_STYLES, OUTLINE } from '../../src/features/character/sprites'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const outDir = join(root, 'docs', 'art')
const refDir = join(outDir, 'reference')

// ---- 大きさとマス目 ----
// いまのキャラクター（16 × 22 ピクセル）の 1 ピクセルを 2 × 2 マスにして、32 × 48 マスのキャンバスに置く（上に 4 マスの余白）。
// 1 マスは 32px なので、キャンバスは 1024 × 1536（GPT の画像生成で選べる縦長の大きさ）
const CELL = 32
const GRID = { w: 32, h: 48 }
const CANVAS = `${GRID.w * CELL}×${GRID.h * CELL}`
const SCALE = 2
const TOP_MARGIN = GRID.h - CHARACTER_HEIGHT * SCALE
const PET_GRID = { w: 32, h: 32 }
const PET_CANVAS = `${PET_GRID.w * CELL}×${PET_GRID.h * CELL}`

/** 性別ごとに描き分けるスロット（服）。それ以外は男女共通の 1 枚 */
const GENDERED_SLOTS: readonly EquipSlot[] = ['top', 'bottom']
const GENDER_LIST = Object.keys(GENDERS) as GenderId[]
const GENDER_WORD: Record<GenderId, string> = { boy: '男の子', girl: '女の子' }

const SLOT_WORD: Partial<Record<EquipSlot, string>> = {
  head: '頭にかぶるもの',
  top: '上半身の服',
  bottom: '下半身の服',
  shoes: '靴',
  accessory: 'アクセサリー',
}
/** 装備の種類ごとの描き方（そのアイテムの種類の 1 行だけを入れる） */
const SLOT_DRAW: Partial<Record<EquipSlot, string>> = {
  head: '頭の上にかぶる部分だけ。ショート・ボブ・ロングのどの髪の上にかぶっても合う形。',
  top: '首もとから腰まで（袖を含む）。腕・手・首は描かない。',
  bottom: '腰から下。脚・靴は描かない。',
  shoes: '足首から下を左右とも。',
  accessory: '首・胸もと・肩・腰などに付ける小物だけ。',
}
/** 質を上げるところ（種類ごと） */
const SLOT_DETAIL: Partial<Record<EquipSlot, string>> = {
  head: 'つばや飾りの立体感、布や金属の質感がわかる影',
  top: '服のしわ・ぬい目・えり・ボタンや模様',
  bottom: 'すその折り返し・ぬい目・ポケットやひだ',
  shoes: '靴ひも・つま先のハイライト・底の色',
  accessory: '形のふちのハイライトと、細かい飾り',
}

const RARITY_STYLE: Record<Rarity, string> = {
  N: 'シンプルで日常的、飾りは少なめ',
  R: 'ワンポイントの飾りや模様、白いふちどり',
  SR: '豪華、金色のふちどりや細かい模様',
  SSR: '伝説級、金色と光の粒（キャラより目立ちすぎない）',
}

// ---- 画風と決まり（1 つのプロンプトだけで 1 回で描けるよう、毎回入れる） ----
const DOT_HEAD = [
  '【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】',
  'Pixel art sprite layer for a retro RPG. Hard square pixels on a fixed grid, flat colors, no anti-aliasing, no gradients, no blur.',
]
/** いまのキャラクターに合わせる（体・顔・大きさは変えない） */
const KEEP_CHARACTER =
  '添付の見本は、スマホゲーム「EhimeWalk」のいまのキャラクターです。キャラの形・大きさ・顔・雰囲気（シンプルでかわいい、太めのふちどり）はこのままにして、頼んだものだけを、いまより少しクオリティを上げて描いてください。'
const QUALITY = (what: string) =>
  `クオリティの上げ方：見本は 1 つの点が 2 × 2 マス。新しく描くものは 1 マスずつ使って、いまの 2 倍の細かさで描く（${what}）。影は 2 段まで。`
const pixelRule = (grid: { w: number; h: number }) =>
  `描き方：横 ${grid.w} × 縦 ${grid.h} マスの方眼に、1 マス ${CELL}px の正方形でベタ塗り。ふちどりは 1 マスの焦げ茶（${OUTLINE}）。文字・ロゴは入れない。`
const LAYER_RULE = `大きさ：${CANVAS}、背景は透明の PNG。添付の見本のキャラとマス目までぴったり重なる位置・大きさで、頼んだものだけを描く（体・顔・ほかの服は描かずに透明）。`
const SPOT_RULE = 'そのスポットらしさが一目でわかるデザインに（実在の建物・人物をそのまま描かず、色・形・模様に取り入れる）。'

/** キャラに重ねる絵のプロンプト：画風 → 見本 → 頼むもの → 決まり */
const layerPrompt = (body: (string | false | undefined)[], detail: string) =>
  [...DOT_HEAD, KEEP_CHARACTER, ...body, QUALITY(detail), pixelRule(GRID), LAYER_RULE].filter(Boolean).join('\n')

// ---- 見本の画像（いまのドット絵を、そのまま 1024×1536 に拡大した PNG） ----
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
/** RGBA の画素から PNG を作る */
function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
const hex = (color: string): [number, number, number] => {
  const h = color.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.slice(0, 6)
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}
/** ドット絵のレイヤーを、1 ピクセル = px の正方形で描いた PNG にする（上に topPx の余白） */
function renderPng(layers: readonly PixelLayer[], size: { w: number; h: number }, px: number, topPx: number, canvas: { w: number; h: number }): Buffer {
  const grid: (string | null)[] = new Array(size.w * size.h).fill(null)
  for (const layer of layers) {
    const ox = layer.offsetX ?? 0
    const oy = layer.offsetY ?? 0
    layer.rows.forEach((row, y) => {
      ;[...row].forEach((ch, x) => {
        const color = layer.palette[ch]
        const gx = x + ox
        const gy = y + oy
        if (ch === '.' || !color || gx < 0 || gy < 0 || gx >= size.w || gy >= size.h) return
        grid[gy * size.w + gx] = color
      })
    })
  }
  const rgba = new Uint8Array(canvas.w * canvas.h * 4)
  for (let gy = 0; gy < size.h; gy++) {
    for (let gx = 0; gx < size.w; gx++) {
      const color = grid[gy * size.w + gx]
      if (!color) continue
      const [r, g, b] = hex(color)
      for (let y = topPx + gy * px; y < topPx + (gy + 1) * px; y++) {
        for (let x = gx * px; x < (gx + 1) * px; x++) {
          const i = (y * canvas.w + x) * 4
          rgba[i] = r
          rgba[i + 1] = g
          rgba[i + 2] = b
          rgba[i + 3] = 255
        }
      }
    }
  }
  return encodePng(canvas.w, canvas.h, rgba)
}

const PX = CELL * SCALE
const CANVAS_PX = { w: GRID.w * CELL, h: GRID.h * CELL }
/** 背景（CSS）は絵にできないので、見本の装備からは外す */
const STARTER_OUTFIT = Object.fromEntries(Object.entries(STARTER_EQUIPMENT).filter(([slot]) => slot !== 'background'))
const appearance = (gender: GenderId, hairStyle: Appearance['hairStyle'] = 'short'): Appearance => ({
  gender,
  hairStyle,
  hairColor: 'brown',
  skinTone: 'light',
  eyeColor: 'brown',
})
/** 見本の画像を書き出す（同じものは 1 回だけ） */
const references = new Map<string, Buffer>()
function reference(name: string, character: Character): string {
  const file = `reference/${name}.png`
  if (!references.has(file)) {
    references.set(file, renderPng(buildCharacterLayers(character), { w: CHARACTER_WIDTH, h: CHARACTER_HEIGHT }, PX, TOP_MARGIN * CELL, CANVAS_PX))
  }
  return file
}
/** 髪のない見本（髪を描いてもらうとき）。髪は透明にする */
function referenceNoHair(gender: GenderId): string {
  const file = `reference/ref_${gender}_nohair.png`
  if (!references.has(file)) {
    const character: Character = { name: '', appearance: appearance(gender), equipped: STARTER_OUTFIT }
    const layers = buildCharacterLayers(character).map((layer) =>
      'H' in layer.palette ? { ...layer, rows: layer.rows.map((row) => row.replace(/[Hh]/g, '.').replace(/O/g, '.')) } : layer,
    )
    references.set(file, renderPng(layers, { w: CHARACTER_WIDTH, h: CHARACTER_HEIGHT }, PX, TOP_MARGIN * CELL, CANVAS_PX))
  }
  return file
}
const baseRef = (gender: GenderId) => reference(`ref_${gender}`, { name: '', appearance: appearance(gender), equipped: STARTER_OUTFIT })

// ---- 作る画像の一覧（種類ごとのファイルに分ける） ----
type DocId = 'hair' | 'equip' | 'spot-top' | 'spot-head' | 'spot-other' | 'pet-bg'
const DOCS: Record<DocId, { file: string; title: string; lead: string }> = {
  hair: { file: '1-hair.md', title: '髪（髪型 × 色、男の子・女の子）', lead: 'キャラクターの髪です。体と顔はいまのドット絵のままで、髪だけを描き直します。' },
  equip: { file: '2-equipment.md', title: '装備（初期装備・ガチャ）', lead: 'キャラクターを作るときに選べる服と、ガチャで出る装備です。' },
  'spot-top': {
    file: '3-spot-tops.md',
    title: '現地の限定装備：上半身の服',
    lead: '観光スポットを訪れると交換できる、上半身の服です（男の子用・女の子用）。',
  },
  'spot-head': {
    file: '4-spot-heads.md',
    title: '現地の限定装備：頭にかぶるもの',
    lead: '観光スポットを訪れると交換できる、帽子・兜・冠などです（男女共通）。',
  },
  'spot-other': {
    file: '5-spot-accessories.md',
    title: '現地の限定装備：アクセサリー・マント・靴',
    lead: '観光スポットを訪れると交換できる、アクセサリー・マント・リュック・靴です（男女共通）。',
  },
  'pet-bg': { file: '6-pets-backgrounds.md', title: 'ペットと背景', lead: 'キャラクターの横に並ぶペットと、キャラクターの後ろの背景です。' },
}

interface Asset {
  file: string
  doc: DocId
  title: string
  /** 重ねる場所（画面に組み込むとき使う） */
  layer: 'hair_back' | 'hair_front' | 'item_back' | 'item_front' | 'pet' | 'background'
  slot?: EquipSlot
  itemId?: string
  gender?: GenderId
  attach: string[]
  prompt: string
}
const assets: Asset[] = []

// 1. 髪（髪型 × 色）。見本は、いまの髪のキャラ（茶色）と、髪のないキャラ
for (const gender of GENDER_LIST) {
  const who = GENDER_WORD[gender]
  for (const [styleId, style] of Object.entries(HAIR_STYLES)) {
    const now = reference(`ref_${gender}_hair_${styleId}`, {
      name: '',
      appearance: appearance(gender, styleId as Appearance['hairStyle']),
      equipped: STARTER_OUTFIT,
    })
    const shape =
      styleId === 'short'
        ? `${who}らしいショート（耳が少し見える）`
        : styleId === 'bob'
          ? `${who}らしいボブ（あご下くらい）`
          : `${who}らしいロング（胸のあたりまで${gender === 'boy' ? '。後ろで1つに結んでもよい' : ''}）`
    for (const [colorId, color] of Object.entries(HAIR_COLORS)) {
      const hasBack = styleId !== 'short'
      const front = `hair/hair_${gender}_${styleId}_${colorId}_front.png`
      assets.push({
        file: front,
        doc: 'hair',
        title: `髪・前（${who}・${style.label}・${color.label}）`,
        layer: 'hair_front',
        gender,
        attach: [now, referenceNoHair(gender)],
        prompt: layerPrompt(
          [
            `頼むもの：髪（顔より手前の部分）だけ。${shape}。色は ${color.H}、影は ${color.h}。${hasBack ? '後ろ髪は別の絵にするので描かない。' : ''}`,
            '添付 1 枚目はいまの髪の形、2 枚目は髪のないキャラ（この上にかぶせる）。形はいまの髪に近いままでよい。',
          ],
          '毛の束の流れ・前髪のすき間・つやのハイライト',
        ),
      })
      if (hasBack) {
        assets.push({
          file: `hair/hair_${gender}_${styleId}_${colorId}_back.png`,
          doc: 'hair',
          title: `髪・後ろ（${who}・${style.label}・${color.label}）`,
          layer: 'hair_back',
          gender,
          attach: [now, front],
          prompt: layerPrompt(
            [
              `頼むもの：体の後ろに見える後ろ髪だけ。${shape}。色は ${color.H}、影は ${color.h}。`,
              '添付 1 枚目はいまの髪の形、2 枚目は先に描いた「髪・前」（これと自然につながる形にする）。前髪は描かない。',
            ],
            '毛先の束と、つやのハイライト',
          ),
        })
      }
    }
  }
}

// 2. 装備（アイテム）・ペット・背景
/** 手作りの絵の色（いまのドット絵のパレット）。仮の絵（色は自動）のアイテムは出さない */
function itemColors(item: ItemMaster): string[] {
  if (item.artStatus === 'placeholder') return []
  const v = item.visual
  const palettes = v.kind === 'outfit' ? [v.front.palette, v.back?.palette ?? {}] : v.kind === 'pet' ? [v.sprite.palette] : []
  const colors = new Set<string>()
  for (const p of palettes) for (const [key, c] of Object.entries(p)) if (key !== 'O' && key !== 'E' && c !== OUTLINE) colors.add(c)
  return [...colors]
}

/** アイテムの説明（1 行）。限定装備はスポットとモチーフ */
function itemLine(item: ItemMaster): string {
  if (item.acquisitionType !== 'spot') return `「${item.name}」：${item.description}`
  const spot = item.spotId ? getSpot(item.spotId) : undefined
  const [, feature] = item.description.split('：')
  return `「${item.name}」：${spot ? `${spot.municipality}「${spot.name}」の記念の装備。` : ''}${feature ? `モチーフは${feature}。` : item.description}${SPOT_RULE}`
}

function detailLines(item: ItemMaster): string[] {
  const colors = itemColors(item)
  return [
    itemLine(item),
    `${colors.length ? `色：${colors.join('、')}（いまの色）。` : '色：モチーフに合う明るい色。'}レア度 ${item.rarity}（${RARITY_STYLE[item.rarity]}）。`,
  ]
}

function docOf(item: ItemMaster): DocId {
  if (item.visual.kind !== 'outfit') return 'pet-bg'
  if (item.acquisitionType !== 'spot') return 'equip'
  if (item.category === 'top') return 'spot-top'
  if (item.category === 'head') return 'spot-head'
  return 'spot-other'
}

const SOURCE_ORDER = ['starter', 'gacha', 'spot', 'login_bonus']
const sortedItems = [...ITEMS.values()].sort((a, b) => SOURCE_ORDER.indexOf(a.acquisitionType) - SOURCE_ORDER.indexOf(b.acquisitionType))

for (const item of sortedItems) {
  const doc = docOf(item)
  const handMade = item.artStatus !== 'placeholder'
  if (item.visual.kind === 'pet') {
    const sprite = item.visual.sprite
    const now = handMade ? `reference/${item.itemId}.png` : undefined
    // いまのペット（8 × 8）を、16 × 16 の真ん中に置いて 1024×1024 に拡大する
    if (now) {
      references.set(
        now,
        renderPng([{ ...sprite, offsetX: 4, offsetY: 4 }], { w: 16, h: 16 }, (PET_GRID.w * CELL) / 16, 0, { w: PET_GRID.w * CELL, h: PET_GRID.h * CELL }),
      )
    }
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      title: `ペット「${item.name}」`,
      layer: 'pet',
      slot: 'pet',
      itemId: item.itemId,
      attach: [baseRef('boy'), ...(now ? [now] : [])],
      prompt: [
        ...DOT_HEAD,
        `スマホゲーム「EhimeWalk」のキャラクター（添付 1 枚目）の横についてくるペットを 1 匹描いてください。キャラと同じ、シンプルでかわいいドット絵にする（添付のキャラは大きさの目安。絵には描かない）。`,
        ...detailLines(item),
        now ? '添付 2 枚目は、いまのこのペットのドット絵。デザインはこのままで、少しクオリティを上げる。' : undefined,
        '目は点で、ななめ前を向いて、ちょこんと立つか座る。',
        `クオリティ：いまより細かいマスで、毛やからだのつや・ふちのハイライトを入れる。影は 2 段まで。`,
        pixelRule(PET_GRID),
        `大きさ：${PET_CANVAS}、背景は透明の PNG。ペットは真ん中に、横 16 マスくらい。`,
      ]
        .filter(Boolean)
        .join('\n'),
    })
    continue
  }
  if (item.visual.kind === 'background') {
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      title: `背景「${item.name}」`,
      layer: 'background',
      slot: 'background',
      itemId: item.itemId,
      attach: [baseRef('boy')],
      prompt: [
        ...DOT_HEAD,
        'スマホゲーム「EhimeWalk」のキャラクター（添付）の後ろに置く背景を描いてください。キャラと合う、昔のRPGのフィールドのようなドット絵の風景にする（添付のキャラは大きさの目安。絵には描かない）。',
        ...detailLines(item),
        '人物・動物・文字は描かない。真ん中の下は、キャラが立てる地面や道にする。空・海・山もグラデーションにせず、2〜3 段の色の帯やドットの模様で表す。',
        pixelRule(GRID),
        `大きさ：${CANVAS}、透明にしない（画面いっぱいの風景）。`,
      ].join('\n'),
    })
    continue
  }
  const word = SLOT_WORD[item.category] ?? 'アクセサリー'
  const draw = SLOT_DRAW[item.category] ?? SLOT_DRAW.accessory
  const detail = SLOT_DETAIL[item.category] ?? SLOT_DETAIL.accessory!
  const genders: (GenderId | undefined)[] = GENDERED_SLOTS.includes(item.category) ? GENDER_LIST : [undefined]
  const hasBack = item.visual.kind === 'outfit' && Boolean(item.visual.back)
  for (const gender of genders) {
    const g = gender ?? 'boy'
    const who = gender ? `${GENDER_WORD[gender]}用` : '男女共通'
    // 手作りの絵があるアイテムは、それを着たいまのキャラも見本にする（デザインを引きつぐ）
    const now = handMade
      ? reference(`${item.itemId}_${g}`, { name: '', appearance: appearance(g), equipped: { ...STARTER_OUTFIT, [item.category]: item.itemId } })
      : undefined
    assets.push({
      file: `items/${item.itemId}${gender ? `_${gender}` : ''}.png`,
      doc,
      title: `${word}「${item.name}」（${who}${hasBack ? '・前' : ''}）`,
      layer: 'item_front',
      slot: item.category,
      itemId: item.itemId,
      gender,
      attach: [baseRef(g), ...(now ? [now] : [])],
      prompt: layerPrompt(
        [
          `頼むもの：${word}${hasBack ? 'の「前」（体の前に見える、えり・留め具・肩ひもなど）' : ''}だけ（${who}）。${draw}`,
          ...detailLines(item),
          now ? '添付 2 枚目は、いまのこの装備を着たキャラ。デザインはこのままで、クオリティを上げる。' : undefined,
          gender === 'boy' && /スカート/.test(item.name)
            ? '男の子用は、同じ色・柄のハーフパンツにする。'
            : gender
              ? `${GENDER_WORD[gender]}に似合う形に（色・柄は男女で同じ）。`
              : '男の子にも女の子にも合う形に。',
        ],
        detail,
      ),
    })
  }
  if (hasBack) {
    const now = handMade
      ? reference(`${item.itemId}_boy`, { name: '', appearance: appearance('boy'), equipped: { ...STARTER_OUTFIT, [item.category]: item.itemId } })
      : undefined
    assets.push({
      file: `items/${item.itemId}_back.png`,
      doc,
      title: `${word}「${item.name}」（男女共通・後ろ）`,
      layer: 'item_back',
      slot: item.category,
      itemId: item.itemId,
      attach: [baseRef('boy'), `items/${item.itemId}${GENDERED_SLOTS.includes(item.category) ? '_boy' : ''}.png`, ...(now ? [now] : [])],
      prompt: layerPrompt(
        [
          `頼むもの：「${item.name}」の「後ろ」（体の後ろに広がるマントのすそ・リュック本体など）だけ。添付 2 枚目の「前」とつながる形・色にする。体に隠れる部分も描いてよい。`,
          ...detailLines(item),
        ],
        '布のひだ・すその折り返し・ふちの飾り',
      ),
    })
  }
}

// ---- 書き出し ----
mkdirSync(outDir, { recursive: true })
// 前の分け方のファイルと見本を消して作り直す
for (const name of readdirSync(outDir)) if (name.endsWith('.md')) rmSync(join(outDir, name))
rmSync(refDir, { recursive: true, force: true })
mkdirSync(refDir, { recursive: true })
for (const [file, png] of references) writeFileSync(join(outDir, file), png)

const FIX_MESSAGE = [
  `ドット絵になっていません。横 ${GRID.w} × 縦 ${GRID.h} マスの方眼に、1 マス ${CELL}px の正方形の点だけで描き直してください。グラデーション・ぼかし・アンチエイリアスは使わず、ベタ塗りと 1 マスの焦げ茶のふちどりだけ。添付のキャラと位置・大きさを合わせてください。`,
  'Redo it as true pixel art: hard square pixels on a fixed grid, flat colors only, no anti-aliasing, no gradients. Keep it aligned with the attached sprite.',
].join('\n')

const docIds = Object.keys(DOCS) as DocId[]
const count = (id: DocId) => assets.filter((a) => a.doc === id).length

for (const id of docIds) {
  const def = DOCS[id]
  const list = assets.filter((a) => a.doc === id)
  const md = [
    `# ${def.title}（${list.length} 枚）`,
    '',
    def.lead,
    '',
    'プロンプトは 1 つ送れば 1 枚描けるようにしています。書いてある「添付」の画像（`docs/art/` からの場所）といっしょに送ってください。進め方は [README](README.md) にあります。',
    '',
    '`frontend/scripts/art/build-art-prompts.ts` が作ったファイルです（手で直さない）。',
    '',
    ...list.flatMap((a) => [
      `## ${a.title}`,
      '',
      `保存するファイル名：\`${a.file}\`　／　添付：${a.attach.map((f) => `\`${f}\``).join('、')}`,
      '',
      '```text',
      a.prompt,
      '```',
      '',
    ]),
  ].join('\n')
  writeFileSync(join(outDir, def.file), md)
}

const itemCount = (source: ItemMaster['acquisitionType']) => [...ITEMS.values()].filter((i) => i.acquisitionType === source).length
const readme = [
  '# EhimeWalk 髪・装備のドット絵（GPT の画像生成に送るプロンプト）',
  '',
  '`frontend/scripts/art/build-art-prompts.ts` がアプリのデータから作ったファイルです（手で直さない）。アイテムを足したら、`frontend` で `npx jiti scripts/art/build-art-prompts.ts` を実行して作り直します。',
  '',
  '## 考え方',
  '',
  'キャラクター（体・顔）は、いまのドット絵のままです。**髪と装備だけ**を、いまより少しクオリティを上げて描き直してもらいます。',
  '',
  `- 添付する見本（\`reference/\`）は、いまのキャラクターをそのまま ${CANVAS} に拡大したものです。いまの 1 つの点が 2 × 2 マスになっています。`,
  `- 新しく描く髪・装備は、同じ ${CANVAS}（横 ${GRID.w} × 縦 ${GRID.h} マス、1 マス ${CELL}px）に、1 マスずつ使って描きます。いまの 2 倍の細かさなので、毛の束・服のしわ・模様などが描けます。`,
  '- 手作りの絵がある装備は、いまのその装備を着たキャラも見本に付けています（デザインを引きつぐため）。',
  '',
  '## ファイル（この順に作る）',
  '',
  '| ファイル | 中身 | 枚数 |',
  '|---|---|---|',
  ...docIds.map((id) => `| [${DOCS[id].file}](${DOCS[id].file}) | ${DOCS[id].title} | ${count(id)} |`),
  `| | 合計 | ${assets.length} |`,
  '',
  `装備は全部で ${ITEMS.size} 個（初期 ${itemCount('starter')}・ガチャ ${itemCount('gacha')}・現地の限定 ${itemCount('spot')}）。上・下の服は男女で 1 枚ずつ、それ以外は男女共通の 1 枚。マント・リュックなどは「前」と「後ろ」の 2 枚に分けます。`,
  '',
  '## 進め方',
  '',
  '1. プロンプトを 1 つコピーして、書いてある「添付」の画像（`docs/art/reference/` など）といっしょに送る。それだけで 1 枚描けます。',
  '2. できた画像を、書いてある「ファイル名」で保存する。',
  '3. 少しずつ送ってください。画面に組み込むときに、位置のずれは合わせます。',
  '',
  '## ドット絵にならなかったとき',
  '',
  '同じ会話で、これを送って描き直してもらいます。',
  '',
  '```text',
  FIX_MESSAGE,
  '```',
  '',
  '色違い（髪の色）は、最初の 1 枚を添付して「色だけ変えて、形は変えないで」と頼むと、形がそろいやすくなります。',
  '',
  '## 重ね方（画面に組み込むときの順番。下から）',
  '',
  `背景 → 装備の後ろ（マントなど）→ 後ろ髪 → 体・顔（いまのドット絵）→ 下半身 → 靴 → 上半身 → 前髪 → 頭 → アクセサリー。ペットはキャラの横に別に置きます。すべて ${CANVAS} で、同じ位置に重ねます。一覧は \`art-manifest.json\` にあります。`,
  '',
].join('\n')
writeFileSync(join(outDir, 'README.md'), readme)

writeFileSync(
  join(outDir, 'art-manifest.json'),
  JSON.stringify(
    {
      note: 'build-art-prompts.ts が作った一覧（手で直さない）。file は frontend/public/art/ からの場所。体・顔はいまのドット絵（16×22）を 2 倍にして、上に topMarginCells の余白を空けて置く',
      canvas: CANVAS,
      petCanvas: PET_CANVAS,
      cellPx: CELL,
      grid: GRID,
      petGrid: PET_GRID,
      characterScale: SCALE,
      topMarginCells: TOP_MARGIN,
      genderedSlots: GENDERED_SLOTS,
      assets: assets.map(({ prompt: _prompt, ...rest }) => rest),
    },
    null,
    1,
  ) + '\n',
)
console.log(`assets: ${assets.length}, references: ${references.size}`)
for (const id of docIds) console.log(`  ${DOCS[id].file}: ${count(id)}`)
