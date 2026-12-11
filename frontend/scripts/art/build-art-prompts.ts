// ドット絵（GPT の画像生成）を「スプライトシート」で頼むプロンプトと、添付する型紙を、アプリのデータから作る。
//   npx jiti scripts/art/build-art-prompts.ts   （frontend で実行）
// 1 回の依頼で、1536×1024 の 1 枚に 8 マス（横 4 × 縦 2）ぶんを描いてもらう。背景はマゼンタ（#FF00FF）にして、
// 保存したシートを cut-sprite-sheets.ts で 1 枚ずつに切り抜く（マゼンタを透明にする）
// 出力（docs/art/）：
//   README.md                  … 進め方（最初に読む）
//   1-character.md など         … 種類ごとのシートのプロンプト（1 つ送れば 1 シート）
//   guides/sheet_NN.png        … 添付する型紙（いまのキャラを、各マスの位置に置いたもの）
//   reference/ref_boy.png など  … いまのキャラ（頭身・雰囲気の見本）
//   sheets.json                … シートとマスの一覧（切り抜きに使う）
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PixelLayer } from '../../src/components/PixelArt'
import { EHIME_GACHA_ITEMS } from '../../src/data/ehimeGachaItems'
import { ITEMS, STARTER_EQUIPMENT, type ItemMaster } from '../../src/data/items'
import { getSpot } from '../../src/data/spots'
import type { Appearance, Character, EquipSlot, GenderId, Rarity } from '../../src/domain/types'
import { buildCharacterLayers } from '../../src/features/character/characterLayers'
import {
  CHARACTER_HEIGHT,
  CHARACTER_WIDTH,
  EYE_COLORS,
  GENDERS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTLINE,
  SKIN_TONES,
} from '../../src/features/character/sprites'
import { encodePng, type Image } from './png'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const outDir = join(root, 'docs', 'art')

// ---- シートの形 ----
const SHEET = { w: 1536, h: 1024, cols: 4, rows: 2 }
const CELL = { w: SHEET.w / SHEET.cols, h: SHEET.h / SHEET.rows }
const PER_SHEET = SHEET.cols * SHEET.rows
/** 切り抜くときに透明にする色 */
const KEY = '#FF00FF'
/** 型紙のいまのキャラ（16 × 22 ピクセル）を、1 ピクセル 16px で、マスの下の真ん中に置く */
const GUIDE_PX = 16
const CHAR_BOX = { w: CHARACTER_WIDTH * GUIDE_PX, h: CHARACTER_HEIGHT * GUIDE_PX }
const CHAR_POS = { x: (CELL.w - CHAR_BOX.w) / 2, y: CELL.h - CHAR_BOX.h - 48 }
/** 新しいドット絵の 1 点（型紙の 1 ピクセルを 2 × 2 点にする＝2 倍の細かさ） */
const DOT = GUIDE_PX / 2

const GENDER_LIST = Object.keys(GENDERS) as GenderId[]
const GENDER_WORD: Record<GenderId, string> = { boy: '男の子', girl: '女の子' }
/** 性別ごとに描き分けるスロット（服）。それ以外は男女共通の 1 枚 */
const GENDERED_SLOTS: readonly EquipSlot[] = ['top', 'bottom']

const SLOT_WORD: Partial<Record<EquipSlot, string>> = {
  head: '頭にかぶるもの',
  top: '上半身の服',
  bottom: '下半身の服',
  shoes: '靴',
  accessory: 'アクセサリー',
  food: '食べ物',
}
const SLOT_DRAW: Partial<Record<EquipSlot, string>> = {
  head: '頭の上にかぶる部分だけ（どの髪型にも合う形）',
  top: '首もとから腰まで（袖を含む。腕・手は描かない）',
  bottom: '腰から下（脚・靴は描かない）',
  shoes: '足首から下を左右とも',
  accessory: '首・胸もと・肩・腰に付ける小物だけ',
}
const RARITY_STYLE: Record<Rarity, string> = {
  N: 'シンプル',
  R: 'ワンポイントの飾り',
  SR: '豪華・金のふちどり',
  SSR: '伝説級・金と光の粒',
}

// ---- マスに描くもの ----
type Kind = 'character' | 'part' | 'pet' | 'background' | 'food'
type DocId =
  | 'character'
  | 'hair'
  | 'equip'
  | 'spot-top'
  | 'spot-head'
  | 'spot-other'
  | 'pet-bg'
  // あとから足したアイテム（1〜7 のシートの番号を変えないよう、別のファイル・続きの番号にする）
  | 'add-equip'
  | 'add-food'
  | 'add-pet-bg'
/** あとから足したアイテム（2026-12-10 のガチャの愛媛のアイテム） */
const ADDED = new Set(EHIME_GACHA_ITEMS.map((item) => item.itemId))
const isAddedDoc = (doc: DocId) => doc.startsWith('add-')
interface Asset {
  /** 切り抜いたあとのファイル（frontend/public/art/ から） */
  file: string
  doc: DocId
  kind: Kind
  /** マスの説明（1 行） */
  desc: string
  slot?: EquipSlot
  itemId?: string
  gender?: GenderId
  /** 型紙に置くキャラ（なし＝空のマス） */
  guide?: 'full' | 'nohair' | 'body'
  layer: string
}
const assets: Asset[] = []
const color = (c: { H: string; h: string }) => `${c.H}（影 ${c.h}）`

// 0. キャラクター：基準のキャラ → 体（肌の色）→ 顔（目の色）
for (const gender of GENDER_LIST) {
  assets.push({
    file: `base/base_${gender}.png`,
    doc: 'character',
    kind: 'character',
    layer: 'base_reference',
    gender,
    guide: 'full',
    desc: `基準のキャラ（${GENDER_WORD[gender]}）：いまのキャラをそのまま全身で描き直す。茶色のショート、水色のTシャツ、デニム、茶色のブーツ${gender === 'girl' ? '、まつげあり' : ''}`,
  })
}
for (const gender of GENDER_LIST) {
  for (const [id, skin] of Object.entries(SKIN_TONES)) {
    assets.push({
      file: `base/body_${gender}_${id}.png`,
      doc: 'character',
      kind: 'part',
      layer: 'body',
      gender,
      guide: 'body',
      desc: `体（${GENDER_WORD[gender]}・肌 ${skin.S}）：頭・首・腕・脚と白い下着だけ。髪・目・服は描かない`,
    })
  }
  for (const [id, eye] of Object.entries(EYE_COLORS)) {
    assets.push({
      file: `base/face_${gender}_${id}.png`,
      doc: 'character',
      kind: 'part',
      layer: 'face',
      gender,
      guide: 'body',
      desc: `顔のパーツ（${GENDER_WORD[gender]}・目 ${eye.E}${gender === 'girl' ? '・まつげ' : ''}）：目と、入れるならまゆ・ほっぺだけ`,
    })
  }
}

// 1. 髪（前と後ろは同じシートの隣のマスに）
for (const gender of GENDER_LIST) {
  for (const [styleId, style] of Object.entries(HAIR_STYLES)) {
    for (const [colorId, c] of Object.entries(HAIR_COLORS)) {
      const label = `${GENDER_WORD[gender]}・${style.label}・${color(c)}`
      assets.push({
        file: `hair/hair_${gender}_${styleId}_${colorId}_front.png`,
        doc: 'hair',
        kind: 'part',
        layer: 'hair_front',
        gender,
        guide: 'nohair',
        desc: `髪・前（${label}）：顔より手前の髪だけ`,
      })
      if (styleId !== 'short') {
        assets.push({
          file: `hair/hair_${gender}_${styleId}_${colorId}_back.png`,
          doc: 'hair',
          kind: 'part',
          layer: 'hair_back',
          gender,
          guide: 'nohair',
          desc: `髪・後ろ（${label}）：体の後ろに見える後ろ髪だけ（左隣の前髪とつながる形）`,
        })
      }
    }
  }
}

// 2. 装備・ペット・背景
function itemColors(item: ItemMaster): string[] {
  if (item.artStatus === 'placeholder') return []
  const v = item.visual
  const palettes =
    v.kind === 'outfit' ? [v.front.palette, v.back?.palette ?? {}] : v.kind === 'pet' || v.kind === 'food' ? [v.sprite.palette] : []
  const colors = new Set<string>()
  for (const p of palettes) for (const [key, c] of Object.entries(p)) if (key !== 'O' && key !== 'E' && c !== OUTLINE) colors.add(c)
  return [...colors]
}
function itemDesc(item: ItemMaster): string {
  const colors = itemColors(item)
  // あとから足したアイテムは、説明の最後の「。」を取る（「。。」にならないように。1〜7 のファイルは変えない）
  let about = ADDED.has(item.itemId) ? item.description.replace(/。$/, '') : item.description
  if (item.acquisitionType === 'spot') {
    const spot = item.spotId ? getSpot(item.spotId) : undefined
    const [, feature] = item.description.split('：')
    about = `${spot ? `${spot.municipality}「${spot.name}」の記念品` : ''}${feature ? `。モチーフ：${feature}` : ''}`
  }
  return `${about}。${colors.length ? `色 ${colors.join('・')}。` : ''}${item.rarity}（${RARITY_STYLE[item.rarity]}）`
}
function docOf(item: ItemMaster): DocId {
  if (ADDED.has(item.itemId)) return item.visual.kind === 'outfit' ? 'add-equip' : item.visual.kind === 'food' ? 'add-food' : 'add-pet-bg'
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
  if (item.visual.kind === 'food') {
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      kind: 'food',
      layer: 'food',
      slot: item.category,
      itemId: item.itemId,
      desc: `食べ物「${item.name}」：${itemDesc(item)}`,
    })
    continue
  }
  if (item.visual.kind === 'pet' || item.visual.kind === 'background') {
    const pet = item.visual.kind === 'pet'
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      kind: pet ? 'pet' : 'background',
      layer: pet ? 'pet' : 'background',
      slot: item.category,
      itemId: item.itemId,
      desc: `${pet ? 'ペット' : '背景'}「${item.name}」：${itemDesc(item)}`,
    })
    continue
  }
  const word = SLOT_WORD[item.category] ?? 'アクセサリー'
  const genders: (GenderId | undefined)[] = GENDERED_SLOTS.includes(item.category) ? GENDER_LIST : [undefined]
  const hasBack = item.visual.kind === 'outfit' && Boolean(item.visual.back)
  for (const gender of genders) {
    const who = gender ? `${GENDER_WORD[gender]}用` : '男女共通'
    const boyShorts = gender === 'boy' && /スカート/.test(item.name) ? '。男の子用は同じ柄のハーフパンツ' : ''
    assets.push({
      file: `items/${item.itemId}${gender ? `_${gender}` : ''}.png`,
      doc,
      kind: 'part',
      layer: 'item_front',
      slot: item.category,
      itemId: item.itemId,
      gender,
      guide: 'full',
      desc: `${word}「${item.name}」（${who}${hasBack ? '・前：えり・留め具など体の前の部分だけ' : ''}）：${itemDesc(item)}${boyShorts}`,
    })
  }
  if (hasBack) {
    assets.push({
      file: `items/${item.itemId}_back.png`,
      doc,
      kind: 'part',
      layer: 'item_back',
      slot: item.category,
      itemId: item.itemId,
      guide: 'full',
      desc: `${word}「${item.name}」（後ろ：体の後ろに広がるすそ・本体だけ。左隣の「前」とつながる形）`,
    })
  }
}

// ---- シートに分ける（種類ごと。前と後ろが別のシートに分かれないようにする） ----
interface Sheet {
  id: string
  doc: DocId
  title: string
  cells: Asset[]
}
const DOCS: Record<DocId, { file: string; title: string }> = {
  character: { file: '1-character.md', title: 'キャラクター（基準のキャラ・体・顔）' },
  hair: { file: '2-hair.md', title: '髪' },
  equip: { file: '3-equipment.md', title: '装備（初期装備・ガチャ）' },
  'spot-top': { file: '4-spot-tops.md', title: '現地の限定装備：上半身の服' },
  'spot-head': { file: '5-spot-heads.md', title: '現地の限定装備：頭にかぶるもの' },
  'spot-other': { file: '6-spot-accessories.md', title: '現地の限定装備：アクセサリー・マント・靴' },
  'pet-bg': { file: '7-pets-backgrounds.md', title: 'ペットと背景' },
  'add-equip': { file: '8-ehime-equipment.md', title: '追加：愛媛のガチャ装備（服・靴・頭・アクセサリー）' },
  'add-food': { file: '9-ehime-food.md', title: '追加：食べ物（右手に持つ）' },
  'add-pet-bg': { file: '10-ehime-pets-backgrounds.md', title: '追加：愛媛のペットと背景' },
}
const docIds = Object.keys(DOCS) as DocId[]
const sheets: Sheet[] = []
const pushSheet = (doc: DocId, cells: Asset[]) => {
  const id = `sheet_${String(sheets.length + 1).padStart(2, '0')}`
  sheets.push({ id, doc, title: DOCS[doc].title, cells })
}
for (const doc of docIds) {
  const list = assets.filter((a) => a.doc === doc)
  if (doc === 'character') {
    // 最初のシートは基準のキャラ 2 体だけ（画風が決まってから、残りを頼む）
    pushSheet(doc, list.filter((a) => a.kind === 'character'))
    const rest = list.filter((a) => a.kind !== 'character')
    for (let i = 0; i < rest.length; i += PER_SHEET) pushSheet(doc, rest.slice(i, i + PER_SHEET))
    continue
  }
  if (doc === 'pet-bg' || doc === 'add-pet-bg') {
    // ペットと背景は分ける（背景はマスいっぱいに描くため）
    for (const kind of ['pet', 'background'] as const) {
      const group = list.filter((a) => a.kind === kind)
      for (let i = 0; i < group.length; i += PER_SHEET) pushSheet(doc, group.slice(i, i + PER_SHEET))
    }
    continue
  }
  let cells: Asset[] = []
  for (let i = 0; i < list.length; i++) {
    const a = list[i]
    const next = list[i + 1]
    // 「前」と、その次の「後ろ」は同じシートに入れる
    const pair = next && (next.layer === 'item_back' || next.layer === 'hair_back') ? 2 : 1
    if (a.layer === 'item_back' || a.layer === 'hair_back') continue
    if (cells.length + pair > PER_SHEET) {
      pushSheet(doc, cells)
      cells = []
    }
    cells.push(a)
    if (pair === 2) cells.push(next)
  }
  if (cells.length) pushSheet(doc, cells)
}

// ---- 型紙（マゼンタの上に、各マスのキャラの位置を描く） ----
const STARTER_OUTFIT = Object.fromEntries(Object.entries(STARTER_EQUIPMENT).filter(([slot]) => slot !== 'background'))
const appearance = (gender: GenderId): Appearance => ({ gender, hairStyle: 'short', hairColor: 'brown', skinTone: 'light', eyeColor: 'brown' })
function guideLayers(gender: GenderId, guide: NonNullable<Asset['guide']>): PixelLayer[] {
  const character: Character = { name: '', appearance: appearance(gender), equipped: guide === 'body' ? {} : STARTER_OUTFIT }
  const layers = buildCharacterLayers(character)
  if (guide === 'full') return layers
  // 髪を消す（髪のレイヤーは H を持つ）
  return layers.map((l) => ('H' in l.palette ? { ...l, rows: l.rows.map((r) => r.replace(/[HhO]/g, '.')) } : l))
}
const rgb = (hex: string) => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
function canvas(w: number, h: number, fill: string): Image {
  const rgba = new Uint8Array(w * h * 4)
  const [r, g, b] = rgb(fill)
  for (let i = 0; i < w * h; i++) rgba.set([r, g, b, 255], i * 4)
  return { width: w, height: h, rgba }
}
function drawLayers(img: Image, layers: readonly PixelLayer[], x0: number, y0: number, px: number) {
  for (const layer of layers) {
    layer.rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const c = layer.palette[ch]
        if (ch === '.' || !c) return
        const [r, g, b] = rgb(c)
        const gx = x0 + (x + (layer.offsetX ?? 0)) * px
        const gy = y0 + (y + (layer.offsetY ?? 0)) * px
        for (let yy = gy; yy < gy + px; yy++) for (let xx = gx; xx < gx + px; xx++) img.rgba.set([r, g, b, 255], (yy * img.width + xx) * 4)
      }),
    )
  }
}
function guideSheet(sheet: Sheet): Buffer {
  const img = canvas(SHEET.w, SHEET.h, KEY)
  sheet.cells.forEach((a, i) => {
    if (!a.guide) return
    const cx = (i % SHEET.cols) * CELL.w
    const cy = Math.floor(i / SHEET.cols) * CELL.h
    drawLayers(img, guideLayers(a.gender ?? 'boy', a.guide), cx + CHAR_POS.x, cy + CHAR_POS.y, GUIDE_PX)
  })
  return encodePng(img)
}
function referenceChar(gender: GenderId): Buffer {
  const img = canvas(CELL.w, CELL.h, '#FFFFFF')
  drawLayers(img, guideLayers(gender, 'full'), CHAR_POS.x, CHAR_POS.y, GUIDE_PX)
  return encodePng(img)
}

// ---- プロンプト ----
const HEAD = [
  '【ドット絵（ピクセルアート）のスプライトシートを 1 枚で描く。ふつうのイラスト・アニメ塗り・3D は不可】',
  'Pixel art sprite sheet, retro 16-bit SNES-era RPG overworld style (like classic Zelda: A Link to the Past / Dragon Quest), original designs. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.',
  '画風：スーパーファミコンのゼルダやドラクエのフィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラに似せず、オリジナルに）。頭身はいまのキャラと同じ約 2 頭身、正面向き。明るく、愛媛・みかんの雰囲気。',
]
const FACE = '顔：口と鼻は描かない（目で表情を伝える）。目は縦長の点に白い光を 1 点。まゆ・ほっぺの薄い赤みは、かわいく見えるなら入れてよい。'
const SHEET_RULES = (count: number, fullBackground: boolean) => [
  `大きさ ${SHEET.w}×${SHEET.h}（横長）。横 ${SHEET.cols} × 縦 ${SHEET.rows} の ${PER_SHEET} マス（1 マス ${CELL.w}×${CELL.h}）に分け、上の段の左から 1〜4、下の段の左から 5〜8。${count < PER_SHEET ? `使うのは 1〜${count} だけで、残りのマスは何も描かない。` : ''}`,
  fullBackground
    ? '各マスは、マスいっぱいの風景にする（マゼンタは使わない）。'
    : `背景はシート全体をマゼンタ単色 ${KEY} にする（切り抜きに使うので、絵の中にマゼンタは使わない）。`,
  'マスの境目に線・枠・番号・文字は描かない。1 マスに 1 つずつ、マスからはみ出さない。',
  `ドットの大きさはすべてのマスで同じ（1 点 ${DOT}px、型紙のキャラの 1 点の半分＝2 倍の細かさ）。ふちどりは 1 点の焦げ茶 ${OUTLINE}、影は 2 段まで。`,
]
const PART_RULE =
  '型紙（添付）のキャラは、マスの中の位置と大きさの目安。キャラが描いてあるマスは、その位置にぴったり重なるように、頼んだもの（髪・服・装備など）だけを描き、キャラの体・顔・ほかの服は描かない（そこもマゼンタ）。'

function sheetPrompt(sheet: Sheet, index: number): { prompt: string; attach: string[] } {
  const kinds = new Set(sheet.cells.map((a) => a.kind))
  const slots = [...new Set(sheet.cells.map((a) => a.slot).filter((s): s is EquipSlot => !!s && !!SLOT_DRAW[s]))]
  const first = index === 0
  // あとから足したシートは、いまアプリで使っている基準のキャラの絵（docs/art/sources）を見本にする
  const added = isAddedDoc(sheet.doc)
  const attach = [
    `guides/${sheet.id}.png`,
    ...(first ? ['reference/ref_boy.png', 'reference/ref_girl.png'] : added ? ['sources/base_boy.png', 'sources/base_girl.png'] : ['sheets/sheet_01.png']),
  ]
  const lines = [
    ...HEAD,
    first
      ? '添付 2・3 枚目は、いまのキャラ（男の子・女の子）。頭身・体形・ポーズ・雰囲気はこのままで、点を細かくして質を上げる（髪の束・服のしわ・ハイライト）。'
      : added
        ? '添付 2・3 枚目は、いまアプリで使っているキャラの絵（男の子・女の子）。画風・ふちどり・色合い・影の付け方をこれにそろえ、このキャラが身につけて（持って）違和感のないデザインにする。'
        : '添付 2 枚目は、最初に描いた基準のキャラのシート。画風・ドットの大きさ・色合いをこれにそろえる。',
    (kinds.has('character') || sheet.cells.some((a) => a.layer === 'face') || kinds.has('pet')) && FACE,
    '',
    'シートの決まり：',
    ...SHEET_RULES(sheet.cells.length, kinds.has('background')).map((l) => `- ${l}`),
    kinds.has('part') && `- ${PART_RULE}`,
    kinds.has('character') && '- 基準のキャラのマスは、型紙のキャラと同じ位置・大きさで、全身を描く（背景はマゼンタ）。',
    kinds.has('pet') && '- ペットはマスの下の真ん中に、マスの幅の 3 分の 1 くらいの大きさで。ななめ前を向いて、ちょこんと座る。',
    kinds.has('food') &&
      '- 食べ物はマスの真ん中に、マスの幅の 3 分の 1 くらいの大きさで、少し上から見た形に。キャラの右手に小さく持たせるので、小さくしても何かわかる、はっきりした形と色にする（串・コップ・器・葉っぱも一緒に）。手・人物・机・お皿の下の影は描かない。',
    added && '- 実在のブランド名・商品名・ロゴ・文字は描かない。見ただけで何かわかる形と色で表す。',
    kinds.has('background') && '- 背景：人物・動物・文字は描かない。下の真ん中はキャラが立てる地面や道。空や海もグラデーションにせず、色の帯やドットの模様で。',
    slots.length > 0 && `- 描く範囲：${slots.map((s) => `${SLOT_WORD[s]}＝${SLOT_DRAW[s]}`).join('／')}。`,
    sheet.cells.some((a) => a.doc.startsWith('spot')) &&
      '- 限定装備は、そのスポットらしさが一目でわかるデザインに（実在の建物・人物はそのまま描かず、色・形・模様に取り入れる）。',
    sheet.cells.some((a) => a.gender && a.slot && GENDERED_SLOTS.includes(a.slot)) &&
      '- 男の子用・女の子用は、色・柄は同じで、それぞれに似合う形に。',
    '',
    '描くもの：',
    ...sheet.cells.map((a, i) => `${i + 1}. ${a.desc}`),
  ]
  return { prompt: lines.filter((l) => l !== false && l !== undefined).join('\n'), attach }
}

// ---- 書き出し ----
mkdirSync(outDir, { recursive: true })
for (const name of readdirSync(outDir)) if (name.endsWith('.md') || name === 'art-manifest.json') rmSync(join(outDir, name))
for (const dir of ['guides', 'reference']) {
  rmSync(join(outDir, dir), { recursive: true, force: true })
  mkdirSync(join(outDir, dir), { recursive: true })
}
mkdirSync(join(outDir, 'sheets'), { recursive: true })
for (const gender of GENDER_LIST) writeFileSync(join(outDir, 'reference', `ref_${gender}.png`), referenceChar(gender))
sheets.forEach((sheet) => writeFileSync(join(outDir, 'guides', `${sheet.id}.png`), guideSheet(sheet)))

const FIX = `ドット絵のスプライトシートになっていません。${SHEET.w}×${SHEET.h} を横 ${SHEET.cols} × 縦 ${SHEET.rows} マスに分け、背景はマゼンタ ${KEY}、四角い点（1 点 ${DOT}px）のベタ塗りで描き直して。位置は型紙に合わせて。Redo as a true pixel art sprite sheet, no anti-aliasing.`

for (const doc of docIds) {
  const list = sheets.filter((s) => s.doc === doc)
  const md = [
    `# ${DOCS[doc].title}（${list.length} シート・${list.reduce((n, s) => n + s.cells.length, 0)} 枚）`,
    '',
    '1 つのプロンプトで 1 シート（最大 8 枚）。「添付」の画像（`docs/art/` から）といっしょに送り、できたシートを「保存先」に保存します。',
    '',
    ...list.flatMap((sheet) => {
      const { prompt, attach } = sheetPrompt(sheet, sheets.indexOf(sheet))
      return [
        `## ${sheet.id}（${sheet.cells.length} 枚）`,
        '',
        `保存先：\`sheets/${sheet.id}.png\`　／　添付：${attach.map((f) => `\`${f}\``).join('、')}`,
        '',
        '```text',
        prompt,
        '```',
        '',
      ]
    }),
  ].join('\n')
  writeFileSync(join(outDir, DOCS[doc].file), md)
}

writeFileSync(
  join(outDir, 'README.md'),
  [
    '# EhimeWalk ドット絵のスプライトシート（GPT に送るプロンプト）',
    '',
    `1 回の依頼で、${SHEET.w}×${SHEET.h} の 1 枚に 8 マスぶん（横 ${SHEET.cols} × 縦 ${SHEET.rows}）を描いてもらい、あとでプログラムで 1 枚ずつに切り抜きます。全部で ${sheets.length} シート・${assets.length} 枚です。`,
    '',
    '画風：スーパーファミコンのゼルダ・ドラクエのフィールドのキャラ風（オリジナル）。頭身はいまのキャラのまま、点を 2 倍細かくして質を上げます。口と鼻は描きません。',
    '',
    '## ファイル（この順に）',
    '',
    '| ファイル | 中身 | シート |',
    '|---|---|---|',
    ...docIds.map((d) => `| [${DOCS[d].file}](${DOCS[d].file}) | ${DOCS[d].title} | ${sheets.filter((s) => s.doc === d).map((s) => s.id.replace('sheet_', '')).join('・')} |`),
    '',
    '## 使い方',
    '',
    '1. プロンプトを 1 つコピーし、「添付」の画像といっしょに送る。添付の `guides/sheet_NN.png` は型紙（マスの区切りと、キャラの位置）。',
    '2. できたシートを `docs/art/sheets/sheet_NN.png` に保存する。',
    '3. 最初は `sheet_01`（基準のキャラ 2 体）。気に入るまで作り直してから次へ（2 枚目以降は、これを添付して画風をそろえます）。',
    '4. 切り抜き：`frontend` で `npx jiti scripts/art/cut-sprite-sheets.ts` を実行すると、マゼンタを透明にして `frontend/public/art/` に 1 枚ずつ書き出します（保存したシートだけ）。',
    '',
    'ドット絵にならなかったら、同じ会話でこれを送る：',
    '',
    '```text',
    FIX,
    '```',
    '',
  ].join('\n'),
)

writeFileSync(
  join(outDir, 'sheets.json'),
  JSON.stringify(
    {
      note: 'build-art-prompts.ts が作った一覧（手で直さない）。cut-sprite-sheets.ts が使う。file は frontend/public/art/ から',
      sheet: SHEET,
      cell: CELL,
      key: KEY,
      dotPx: DOT,
      characterBox: { ...CHAR_POS, ...CHAR_BOX },
      sheets: sheets.map((s) => ({
        id: s.id,
        cells: s.cells.map((a, i) => ({ index: i + 1, file: a.file, layer: a.layer, keyOut: a.kind !== 'background', itemId: a.itemId, gender: a.gender })),
      })),
    },
    null,
    1,
  ) + '\n',
)
console.log(`sheets: ${sheets.length}, assets: ${assets.length}`)
for (const d of docIds) console.log(`  ${DOCS[d].file}: ${sheets.filter((s) => s.doc === d).length}`)
