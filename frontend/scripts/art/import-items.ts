// 装備・ペット・背景のドット絵（GPT で作ったスプライトシート docs/art/sheets/sheet_NN.png）を、アプリの画像にする。
//   npx jiti scripts/art/import-items.ts            （frontend で実行）
//   npx jiti scripts/art/import-items.ts --preview <出力フォルダ>   （キャラに着せた見本も書き出す）
// - シートは横 4 × 縦 2 のマス。どのマスがどのアイテムかは docs/art/sheets.json（build-art-prompts.ts が作った一覧）
// - 絵はマスの中の好きな位置に描かれているので、絵のはしを測って、体のその部分（基準の体 sources/body_*.png の位置）に合わせる。
//   上の服：袖の幅を肩に／下の服：腰の幅を腰に／靴：左右それぞれを足に／帽子：つばを額に、など（下の PLACE）
// - 書き出し：public/art/item/（装備。キャラの絵と同じ縮尺で、絵のあるところだけ）、public/art/pet/、public/art/bg/。
//   置く位置は src/data/generated/itemArt.ts（キャラの絵の左上からの px）
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CHAR_ART_CROP as CROP } from '../../src/data/generated/charArt'
import { decodePng, encodePng, type Image } from './png'

const here = dirname(fileURLToPath(import.meta.url))
const docDir = join(here, '..', '..', '..', 'docs', 'art')
const publicDir = join(here, '..', '..', 'public', 'art')
const listFile = join(here, '..', '..', 'src', 'data', 'generated', 'itemArt.ts')
/** キャラの絵（public/art/char）の縮尺（元の 1024×1536 の 1/2） */
const OUT_SCALE = 0.5

interface Cell {
  index: number
  file: string
  layer: string
  itemId?: string
  gender?: 'boy' | 'girl'
}
interface SheetsJson {
  sheet: { cols: number; rows: number }
  sheets: { id: string; cells: Cell[] }[]
}
const data = JSON.parse(readFileSync(join(docDir, 'sheets.json'), 'utf8')) as SheetsJson

// ---- 絵のはしを測る ----

interface Box { x0: number; y0: number; x1: number; y1: number; n: number }
const solidAt = (img: Image, x: number, y: number) => img.rgba[(y * img.width + x) * 4 + 3] >= 128

/** つながった塊（ななめも続きとみなす） */
function components(img: Image, min = 40): Box[] {
  const { width: W, height: H } = img
  const seen = new Uint8Array(W * H)
  const out: Box[] = []
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || img.rgba[start * 4 + 3] < 128) continue
    const stack = [start]
    seen[start] = 1
    const b: Box = { x0: W, y0: H, x1: 0, y1: 0, n: 0 }
    while (stack.length) {
      const j = stack.pop()!
      const x = j % W
      const y = (j / W) | 0
      b.n++
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          const k = ny * W + nx
          if (!seen[k] && img.rgba[k * 4 + 3] >= 128) { seen[k] = 1; stack.push(k) }
        }
    }
    if (b.n >= min) out.push(b)
  }
  return out.sort((a, b) => b.n - a.n)
}

const union = (a: Box, b: Box): Box => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: a.n + b.n })
const gap = (a: Box, b: Box) => Math.max(0, a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1)

/** 絵の本体（いちばん大きい塊と、その近くの塊。はなれた小さな点＝となりのマスのはみ出しなどは入れない） */
function mainBox(img: Image): Box | null {
  // マスのふちにかかる小さな塊は、となりのマスの絵のはみ出し（いちばん大きい塊は残す）
  const touches = (b: Box) => b.x0 <= 1 || b.y0 <= 1 || b.x1 >= img.width - 2 || b.y1 >= img.height - 2
  // 細長いかけら（となりの絵の切れはし。sheet_28 など）も入れない。きらきら（ほぼ正方形）は残す
  const sliver = (b: Box) => b.x1 - b.x0 + 1 <= 10 && b.y1 - b.y0 + 1 >= 2.5 * (b.x1 - b.x0 + 1)
  const comps = components(img).filter((b, i) => i === 0 || (!touches(b) && !sliver(b)))
  if (comps.length === 0) return null
  let box = comps[0]
  const rest = comps.slice(1)
  let added = true
  while (added) {
    added = false
    for (let i = 0; i < rest.length; i++) {
      if (gap(box, rest[i]) <= 24) {
        box = union(box, rest[i])
        rest.splice(i, 1)
        added = true
        break
      }
    }
  }
  return box
}

/** box の中の、上から frac までの行で、いちばん広い幅（袖・腰・つばの幅を測る） */
function bandWidth(img: Image, box: Box, from: number, to: number): { x0: number; x1: number } {
  let x0 = box.x1
  let x1 = box.x0
  const y0 = box.y0 + Math.floor((box.y1 - box.y0) * from)
  const y1 = box.y0 + Math.ceil((box.y1 - box.y0) * to)
  for (let y = y0; y <= y1; y++)
    for (let x = box.x0; x <= box.x1; x++)
      if (solidAt(img, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  return { x0, x1 }
}

/** つばの線：幅がいちばん広い行の 75% 以上ある、いちばん下の行 */
function brimLine(img: Image, box: Box): { y: number; x0: number; x1: number } {
  const rows: { y: number; x0: number; x1: number }[] = []
  for (let y = box.y0; y <= box.y1; y++) {
    let x0 = -1
    let x1 = -1
    for (let x = box.x0; x <= box.x1; x++) if (solidAt(img, x, y)) { if (x0 < 0) x0 = x; x1 = x }
    if (x0 >= 0) rows.push({ y, x0, x1 })
  }
  const max = Math.max(...rows.map((r) => r.x1 - r.x0))
  const wide = rows.filter((r) => r.x1 - r.x0 >= max * 0.75)
  const widest = rows.find((r) => r.x1 - r.x0 === max)!
  return { y: wide[wide.length - 1].y, x0: widest.x0, x1: widest.x1 }
}

// ---- 体のどこに置くか（基準の体 1024×1536 の座標。sources/body_light.png を測った値） ----

/** 体の真ん中 */
const MID = 512
/** 足：左右の真ん中と、足の裏 */
const FEET = { left: 396, right: 628, bottom: 1366, width: 160 }
/** 左手（画面の右）。右手は食べ物を持つ */
const LEFT_HAND = { x: 712, y: 1056 }
/** 右手（画面の左。characterScene.ts の RIGHT_HAND.art と同じところ） */
const RIGHT_HAND = { x: 312, y: 1053 }

/**
 * 置き方（s：拡大率、x・y：絵の box の左上を置く位置）
 * - widthAt：box の上から from〜to の行の幅を target にして、その幅の真ん中を cx に、box の上を top に
 * - brim：つばの線（brimLine）の幅を target に、その線を y に
 * - fitBox：box の長いほうを size に、box の真ん中を (cx, cy) に（top があれば上をそろえる）
 */
type Place =
  | { kind: 'widthAt'; from: number; to: number; target: number; top: number; cx?: number }
  | { kind: 'brim'; target: number; y: number }
  | { kind: 'bottomAt'; target: number; bottom: number }
  | { kind: 'fitBox'; size: number; cx: number; cy?: number; top?: number; by?: 'height' | 'width' | 'max' }
  | { kind: 'shoes' }

const TOP: Place = { kind: 'widthAt', from: 0, to: 0.4, target: 340, top: 800 }
const TOP_BACK: Place = { kind: 'widthAt', from: 0, to: 0.3, target: 400, top: 796 }
const BOTTOM: Place = { kind: 'widthAt', from: 0, to: 0.25, target: 286, top: 1034 }
/**
 * 帽子：つばを髪の幅（つばの高さで 500〜520px）より少し広くして、前髪の上（額の上のほう）にのせる。
 * 髪より狭いと、横から髪がはみ出して、頭にちょこんとのっているように見える
 */
const HAT: Place = { kind: 'brim', target: 540, y: 540 }

const HEAD: Record<string, Place> = {
  // 冠：頭のてっぺんにのせる
  head_golden_crown: { kind: 'bottomAt', target: 300, bottom: 478 },
  head_ehime_38402_02: { kind: 'bottomAt', target: 300, bottom: 478 },
  // 花かんむり・カチューシャ：頭の上にかける
  head_ehime_38201_15: { kind: 'bottomAt', target: 440, bottom: 540 },
  head_ehime_38506_12: { kind: 'bottomAt', target: 430, bottom: 528 },
  head_ehime_38202_06: { kind: 'bottomAt', target: 430, bottom: 528 },
  head_ehime_38213_07: { kind: 'bottomAt', target: 430, bottom: 528 },
  // ハチマキ：額に巻く
  head_ehime_38442_07: { kind: 'brim', target: 430, y: 586 },
  // 菅笠：頭より広い笠を、頭の上に（あごひもが顔にかからないように）
  head_henro_sugegasa: { kind: 'brim', target: 660, y: 450 },
  // サイクルヘルメット：頭の上半分をおおう
  head_cycle_helmet: { kind: 'brim', target: 580, y: 470 },
  // 兜：横に広がるので少し大きく
  head_castle_kabuto: { kind: 'brim', target: 500, y: 566 },
  head_ehime_38201_04: { kind: 'brim', target: 500, y: 566 },
  head_ehime_38488_01: { kind: 'brim', target: 500, y: 566 },
  head_ehime_38203_02: { kind: 'brim', target: 500, y: 566 },
}

const CAPE: Place = { kind: 'widthAt', from: 0, to: 0.35, target: 380, top: 788 }
const CAPE_BACK: Place = { kind: 'widthAt', from: 0, to: 0.3, target: 420, top: 792 }
const PENDANT: Place = { kind: 'widthAt', from: 0, to: 0.12, target: 150, top: 808 }
const BADGE: Place = { kind: 'fitBox', size: 130, cx: MID, cy: 925, by: 'height' }
const BROOCH: Place = { kind: 'fitBox', size: 86, cx: 566, cy: 896 }
const SCARF: Place = { kind: 'widthAt', from: 0, to: 0.3, target: 270, top: 790 }
const BELT: Place = { kind: 'fitBox', size: 175, cx: 596, top: 1000, by: 'height' }
const HELD = (size: number): Place => ({ kind: 'fitBox', size, cx: LEFT_HAND.x, cy: LEFT_HAND.y })

const ACCESSORY: Record<string, Place> = {
  // マント（前：えり・前の部分）
  ...Object.fromEntries(
    ['accessory_sunset_mantle', 'accessory_ehime_38201_13', 'accessory_ehime_38386_01', 'accessory_ehime_38442_04', 'accessory_ehime_38207_10',
     'accessory_ehime_38202_02', 'accessory_ehime_38205_01', 'accessory_ehime_38213_02', 'accessory_ehime_38213_06'].map((id) => [id, CAPE]),
  ),
  // リュック（前：肩ひも）
  accessory_ehime_38386_06: { kind: 'widthAt', from: 0, to: 0.4, target: 250, top: 814 },
  accessory_ehime_38422_10: { kind: 'widthAt', from: 0, to: 0.4, target: 250, top: 814 },
  // 首から下げるもの
  ...Object.fromEntries(
    ['accessory_mikan_pendant', 'accessory_tobe_pendant', 'accessory_uwakai_pearl', 'accessory_ehime_38402_06', 'accessory_ehime_38386_12',
     'accessory_ehime_38442_02', 'accessory_ehime_38203_05', 'accessory_ehime_38205_06', 'accessory_ehime_38206_05', 'accessory_ehime_38202_16',
     'accessory_ehime_38422_08', 'accessory_ehime_38205_08'].map((id) => [id, PENDANT]),
  ),
  // 肩から下げるポシェット（ひもの輪の幅を肩はばに。袋が腰の横に来る）
  accessory_ehime_38210_04: { kind: 'fitBox', size: 250, cx: 530, top: 812, by: 'width' },
  // お守り・札：胸もとに
  ...Object.fromEntries(['accessory_ehime_38201_11', 'accessory_ehime_38201_17', 'accessory_ehime_38202_04', 'accessory_ehime_38206_02'].map((id) => [id, BADGE])),
  // ブローチ：胸に小さく
  ...Object.fromEntries(['accessory_mizuhiki_brooch', 'accessory_ehime_38205_02', 'accessory_ehime_38213_08'].map((id) => [id, BROOCH])),
  // スカーフ・タオル：首にかける
  accessory_ehime_38201_19: SCARF,
  accessory_ehime_38506_10: SCARF,
  // 腰につけるもの（ベルトとポーチ）
  ...Object.fromEntries(
    ['accessory_ehime_38201_18', 'accessory_ehime_38402_08', 'accessory_ehime_38484_06', 'accessory_ehime_38202_15', 'accessory_ehime_38202_17',
     'accessory_ehime_38422_02'].map((id) => [id, BELT]),
  ),
  // 左手に持つもの
  accessory_ehime_38422_04: HELD(190),
  accessory_ehime_38214_06: HELD(190),
  accessory_ehime_38422_09: HELD(200),
  accessory_ehime_38213_03: HELD(170),
  accessory_ehime_38202_14: HELD(170),
  accessory_ehime_38214_11: { kind: 'fitBox', size: 470, cx: LEFT_HAND.x, cy: LEFT_HAND.y - 30, by: 'height' },
}
/** アクセサリーの後ろ（マント・リュック） */
const ACCESSORY_BACK: Record<string, Place> = {
  accessory_ehime_38386_06: { kind: 'widthAt', from: 0, to: 0.5, target: 300, top: 826 },
  accessory_ehime_38422_10: { kind: 'widthAt', from: 0, to: 0.5, target: 300, top: 826 },
}

function placeOf(cell: Cell, slot: string): Place | null {
  const id = cell.itemId ?? ''
  const back = cell.layer === 'item_back'
  if (slot === 'top') return back ? TOP_BACK : TOP
  if (slot === 'bottom') return BOTTOM
  if (slot === 'shoes') return { kind: 'shoes' }
  if (slot === 'head') return HEAD[id] ?? HAT
  if (slot === 'accessory') return back ? (ACCESSORY_BACK[id] ?? CAPE_BACK) : (ACCESSORY[id] ?? null)
  // 食べ物：右手（画面の左）に持つ。手が絵の下の方に重なるように少し上に
  if (slot === 'food') return { kind: 'fitBox', size: 150, cx: RIGHT_HAND.x, cy: RIGHT_HAND.y - 30 }
  return null
}

// ---- 書き出し ----

/** 絵の一部（box）を、拡大率 scale で切り出す（ニアレストネイバー） */
function scaled(src: Image, box: Box, scale: number): Image {
  const w = Math.max(1, Math.round((box.x1 - box.x0 + 1) * scale))
  const h = Math.max(1, Math.round((box.y1 - box.y0 + 1) * scale))
  const rgba = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = Math.min(box.x1, box.x0 + Math.floor((x + 0.5) / scale))
      const sy = Math.min(box.y1, box.y0 + Math.floor((y + 0.5) / scale))
      const si = (sy * src.width + sx) * 4
      if (src.rgba[si + 3] < 128) continue
      rgba.set([src.rgba[si], src.rgba[si + 1], src.rgba[si + 2], 255], (y * w + x) * 4)
    }
  return { width: w, height: h, rgba }
}

/** box の外を透明にした絵（はなれた点を消す） */
function only(src: Image, boxes: Box[]): Image {
  const rgba = new Uint8Array(src.rgba.length)
  for (const b of boxes)
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const i = (y * src.width + x) * 4
        if (src.rgba[i + 3] >= 128) rgba.set(src.rgba.subarray(i, i + 4), i)
      }
  return { ...src, rgba }
}

export interface ArtPos { x: number; y: number; w: number; h: number }
const itemArt: Record<string, ArtPos> = {}
const petArt: Record<string, { w: number; h: number }> = {}
const bgArt: string[] = []

/** 元の体の座標（x, y・拡大率 s）に置いた絵を、キャラの絵の縮尺で書き出す */
function saveItem(name: string, src: Image, box: Box, s: number, x: number, y: number) {
  const k = s * OUT_SCALE
  const img = scaled(src, box, k)
  const pos = { x: Math.round((x - CROP.x) * OUT_SCALE), y: Math.round((y - CROP.y) * OUT_SCALE), w: img.width, h: img.height }
  const file = join(publicDir, 'item', `${name}.png`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, encodePng(img))
  itemArt[name] = pos
}

/** 置き方に合わせて、拡大率と位置を決めて書き出す */
function placeItem(name: string, cellImg: Image, place: Place) {
  const box = mainBox(cellImg)
  if (!box) {
    console.warn(`  絵がない：${name}`)
    return
  }
  if (place.kind === 'shoes') {
    // 左右の靴を、それぞれの足に（つながっていたら、2 つ分の幅で）
    // 左右は離れて描かれていることが多いので、本体の box ではなく、マスの中の大きい塊 2 つから探す
    const comps = components(cellImg, 20)
    const first = comps[0]
    const second = comps.find((c) => c !== first && c.n >= first.n * 0.3 && c.y0 <= first.y1 && c.y1 >= first.y0)
    const two = second ? [first, second].sort((a, b) => a.x0 - b.x0) : []
    if (two.length === 2) {
      // 左右それぞれに、近くの小さな塊（ひもなど）も入れる
      const split = (two[0].x1 + two[1].x0) / 2
      for (const c of comps) {
        if (c === two[0] || c === two[1]) continue
        const side = (c.x0 + c.x1) / 2 < split ? 0 : 1
        if (gap(two[side], c) <= 12) two[side] = union(two[side], c)
      }
    }
    const img = only(cellImg, two.length === 2 ? two : [box])
    if (two.length === 2) {
      const s = FEET.width / Math.max(two[0].x1 - two[0].x0 + 1, two[1].x1 - two[1].x0 + 1)
      // 2 つを 1 枚の絵にする（左の靴の左上を基準に、元の間かくはそのままにせず、それぞれの足へ）
      const left = scaled(img, two[0], s * OUT_SCALE)
      const right = scaled(img, two[1], s * OUT_SCALE)
      const lx = FEET.left - ((two[0].x1 - two[0].x0 + 1) * s) / 2
      const rx = FEET.right - ((two[1].x1 - two[1].x0 + 1) * s) / 2
      const ly = FEET.bottom - (two[0].y1 - two[0].y0 + 1) * s
      const ry = FEET.bottom - (two[1].y1 - two[1].y0 + 1) * s
      const x0 = Math.min(lx, rx)
      const y0 = Math.min(ly, ry)
      const w = Math.round((Math.max(lx + left.width / OUT_SCALE, rx + right.width / OUT_SCALE) - x0) * OUT_SCALE)
      const h = Math.round((FEET.bottom - y0) * OUT_SCALE)
      const out: Image = { width: w, height: h, rgba: new Uint8Array(w * h * 4) }
      const blit = (p: Image, px: number, py: number) => {
        const ox = Math.round((px - x0) * OUT_SCALE)
        const oy = Math.round((py - y0) * OUT_SCALE)
        for (let yy = 0; yy < p.height; yy++)
          for (let xx = 0; xx < p.width; xx++) {
            const si = (yy * p.width + xx) * 4
            if (p.rgba[si + 3] < 128) continue
            const dx = ox + xx
            const dy = oy + yy
            if (dx >= 0 && dy >= 0 && dx < w && dy < h) out.rgba.set(p.rgba.subarray(si, si + 4), (dy * w + dx) * 4)
          }
      }
      blit(left, lx, ly)
      blit(right, rx, ry)
      const pos = { x: Math.round((x0 - CROP.x) * OUT_SCALE), y: Math.round((y0 - CROP.y) * OUT_SCALE), w, h }
      const file = join(publicDir, 'item', `${name}.png`)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, encodePng(out))
      itemArt[name] = pos
      return
    }
    console.warn(`  靴が 1 つしか見つからない：${name}`)
    const s = (FEET.right - FEET.left + FEET.width) / (box.x1 - box.x0 + 1)
    saveItem(name, img, box, s, MID - ((box.x1 - box.x0 + 1) * s) / 2, FEET.bottom - (box.y1 - box.y0 + 1) * s)
    return
  }
  const img = only(cellImg, [box])
  if (place.kind === 'widthAt') {
    const band = bandWidth(img, box, place.from, place.to)
    const s = place.target / (band.x1 - band.x0 + 1)
    const cx = place.cx ?? MID
    saveItem(name, img, box, s, cx - ((band.x0 + band.x1 + 1) / 2 - box.x0) * s, place.top)
    return
  }
  if (place.kind === 'brim') {
    const brim = brimLine(img, box)
    const s = place.target / (brim.x1 - brim.x0 + 1)
    saveItem(name, img, box, s, MID - ((brim.x0 + brim.x1 + 1) / 2 - box.x0) * s, place.y - (brim.y - box.y0) * s)
    return
  }
  if (place.kind === 'bottomAt') {
    const s = place.target / (box.x1 - box.x0 + 1)
    saveItem(name, img, box, s, MID - ((box.x1 - box.x0 + 1) * s) / 2, place.bottom - (box.y1 - box.y0 + 1) * s)
    return
  }
  const bw = box.x1 - box.x0 + 1
  const bh = box.y1 - box.y0 + 1
  const s = place.size / (place.by === 'height' ? bh : place.by === 'width' ? bw : Math.max(bw, bh))
  const y = place.top ?? (place.cy ?? 0) - (bh * s) / 2
  saveItem(name, img, box, s, place.cx - (bw * s) / 2, y)
}

/** マスを切り出す */
function cellOf(sheet: Image, index: number): Image {
  const cw = Math.floor(sheet.width / data.sheet.cols)
  const ch = Math.floor(sheet.height / data.sheet.rows)
  const i = index - 1
  const x0 = (i % data.sheet.cols) * cw
  const y0 = Math.floor(i / data.sheet.cols) * ch
  const rgba = new Uint8Array(cw * ch * 4)
  for (let y = 0; y < ch; y++) rgba.set(sheet.rgba.subarray(((y0 + y) * sheet.width + x0) * 4, ((y0 + y) * sheet.width + x0 + cw) * 4), y * cw * 4)
  return { width: cw, height: ch, rgba }
}

/**
 * ふちに残ったマゼンタ（背景を抜いた色の残り。sheet_12・45 にある）を透明にする。
 * 透明のとなりにある点だけを見るので、絵の中の紫（マントの色など）は消さない
 */
function dropFringe(img: Image): Image {
  const { width: W, height: H } = img
  const rgba = img.rgba.slice()
  const clear = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || rgba[(y * W + x) * 4 + 3] < 128
  const atEdge = (x: number, y: number) => clear(x + 1, y) || clear(x - 1, y) || clear(x, y + 1) || clear(x, y - 1)
  const bright = (i: number) => rgba[i] > 110 && rgba[i + 2] > 90 && rgba[i + 1] < Math.min(rgba[i], rgba[i + 2]) * 0.55
  const tinted = (i: number) => rgba[i + 2] > rgba[i + 1] + 12 && rgba[i] > rgba[i + 1] + 20
  // 明るいマゼンタのふちがないマスは、そのまま
  let found = 0
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3] >= 128 && bright((y * W + x) * 4) && atEdge(x, y)) found++
  if (found < 10) return img
  // 明るい点は消す
  for (let pass = 0; pass < 2; pass++) {
    const drop: number[] = []
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (rgba[i + 3] >= 128 && bright(i) && atEdge(x, y)) drop.push(i)
      }
    for (const i of drop) rgba[i + 3] = 0
  }
  // 暗いマゼンタがかった点（りんかくに混ざったもの）は、りんかくの色（ふちでいちばん多い暗い色）にする
  const counts = new Map<number, number>()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      if (rgba[i + 3] < 128 || tinted(i) || !atEdge(x, y) || rgba[i] + rgba[i + 1] + rgba[i + 2] > 240) continue
      const key = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  const outline = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0x3a1a0c
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      if (rgba[i + 3] >= 128 && tinted(i) && atEdge(x, y)) rgba.set([outline >> 16, (outline >> 8) & 255, outline & 255], i)
    }
  return { ...img, rgba }
}

/**
 * 背景を抜いていないシート（Gemini などで作った、マゼンタ #FF00FF の背景のままのもの）は、マゼンタに近い色を透明にする。
 * 透明な点が 1 つでもあるシート（もう背景を抜いたもの）は、そのまま
 */
function keyOutMagenta(img: Image): Image {
  const { rgba } = img
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 128) return img
  const out = rgba.slice()
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i], g = out[i + 1], b = out[i + 2]
    const near = Math.abs(r - 255) + g + Math.abs(b - 255) < 120
    if (near || (r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 90)) out[i + 3] = 0
  }
  return { ...img, rgba: out }
}

const slotOf = (cell: Cell) => (cell.itemId ?? '').split('_')[0]

for (const dir of ['item', 'pet', 'bg']) rmSync(join(publicDir, dir), { recursive: true, force: true })
let missing = 0
for (const sheet of data.sheets) {
  const path = join(docDir, 'sheets', `${sheet.id}.png`)
  if (!existsSync(path)) {
    missing++
    continue
  }
  const img = keyOutMagenta(decodePng(readFileSync(path)))
  for (const cell of sheet.cells) {
    if (!cell.itemId) continue
    const raw = cellOf(img, cell.index)
    const cellImg = cell.layer === 'background' ? raw : dropFringe(raw)
    const name = cell.file.replace(/^items\//, '').replace(/\.png$/, '')
    if (cell.layer === 'background') {
      // 背景：マスいっぱいの絵をそのまま
      const file = join(publicDir, 'bg', `${cell.itemId}.png`)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, encodePng(cellImg))
      bgArt.push(cell.itemId)
      continue
    }
    if (cell.layer === 'pet') {
      // ペット：絵のあるところだけ（長いほうを 160px に）
      const box = mainBox(cellImg)
      if (!box) continue
      const out = scaled(only(cellImg, [box]), box, 160 / Math.max(box.x1 - box.x0 + 1, box.y1 - box.y0 + 1))
      const file = join(publicDir, 'pet', `${cell.itemId}.png`)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, encodePng(out))
      petArt[cell.itemId] = { w: out.width, h: out.height }
      continue
    }
    const place = placeOf(cell, slotOf(cell))
    if (!place) {
      console.warn(`  置き方がない：${name}`)
      continue
    }
    placeItem(name, cellImg, place)
  }
  console.log(`${sheet.id}: ${sheet.cells.length} マス`)
}

writeFileSync(
  listFile,
  [
    '// import-items.ts が docs/art/sheets から作ったファイル（手で直さない）',
    '/** 装備の絵（public/art/item/ の名前 → キャラの絵（public/art/char）の左上からの位置と大きさ（px）） */',
    `export const ITEM_ART: Readonly<Record<string, { x: number; y: number; w: number; h: number }>> = ${JSON.stringify(itemArt, null, 1)}`,
    '/** ペットの絵（public/art/pet/ のアイテム ID → 大きさ（px）） */',
    `export const PET_ART: Readonly<Record<string, { w: number; h: number }>> = ${JSON.stringify(petArt, null, 1)}`,
    '/** 背景の絵（public/art/bg/ のアイテム ID。384×512） */',
    `export const BG_ART: ReadonlySet<string> = new Set(${JSON.stringify(bgArt)})`,
    '',
  ].join('\n'),
)
console.log(`装備 ${Object.keys(itemArt).length}・ペット ${Object.keys(petArt).length}・背景 ${bgArt.length}。まだないシート ${missing}`)

// ---- 見本（--preview <フォルダ>）：基準の体と髪に着せた絵を並べる ----
//   --only head,shoes        その部分だけ（1 つずつ着せた見本：p_<部分>_<性別>.png）
//   --hair boy_bob girl_long  髪形を変える（男の子の髪・女の子の髪）
//   --legs                   下の服 × 靴の組み合わせ（足もとだけ：legs_<性別>.png）
//   --outfits                全部の部分を着せた組み合わせ（outfits_<性別>.png）
const previewAt = process.argv.indexOf('--preview')
if (previewAt > 0) {
  const outDir = process.argv[previewAt + 1]
  mkdirSync(outDir, { recursive: true })
  const charDir = join(publicDir, 'char')
  const cache = new Map<string, Image>()
  const loadFile = (file: string) => {
    let img = cache.get(file)
    if (!img) cache.set(file, (img = decodePng(readFileSync(file))))
    return img
  }
  const char = (name: string) => loadFile(join(charDir, `${name}.png`))
  const draw = (dst: Image, src: Image, ox: number, oy: number) => {
    for (let y = 0; y < src.height; y++)
      for (let x = 0; x < src.width; x++) {
        const si = (y * src.width + x) * 4
        if (src.rgba[si + 3] < 128) continue
        const dx = ox + x
        const dy = oy + y
        if (dx >= 0 && dy >= 0 && dx < dst.width && dy < dst.height) dst.rgba.set(src.rgba.subarray(si, si + 4), (dy * dst.width + dx) * 4)
      }
  }
  const argAfter = (flag: string, k = 1) => {
    const at = process.argv.indexOf(flag)
    return at > 0 ? process.argv[at + k] : undefined
  }
  const onlyGroups = argAfter('--only')?.split(',')
  const hairOf = (gender: 'boy' | 'girl') => `hair_${argAfter('--hair', gender === 'boy' ? 1 : 2) ?? (gender === 'boy' ? 'boy_short' : 'girl_bob')}_brown`
  /** 装備の名前（男女で別の絵があればそれ） */
  const nameFor = (id: string, gender: 'boy' | 'girl') => (`${id}_${gender}` in itemArt ? `${id}_${gender}` : id in itemArt ? id : undefined)
  /** アプリ（characterScene.ts）と同じ順で着せる：後ろ → 後ろ髪 → 体 → 顔 → 靴 → 下 → 上 → 前髪 → 頭 → アクセサリー → 食べ物 */
  const ORDER = ['shoes', 'bottom', 'top', '|hair', 'head', 'accessory', 'food']
  function dress(dst: Image, ox: number, oy: number, gender: 'boy' | 'girl', ids: string[]) {
    const hair = hairOf(gender)
    const piece = (name: string) => {
      const pos = itemArt[name]
      draw(dst, loadFile(join(publicDir, 'item', `${name}.png`)), ox + pos.x, oy + pos.y)
    }
    for (const id of ids) if (`${id}_back` in itemArt) piece(`${id}_back`)
    if (existsSync(join(charDir, `${hair}_back.png`))) draw(dst, char(`${hair}_back`), ox, oy)
    draw(dst, char('body_light'), ox, oy)
    draw(dst, char(`face_${gender}_brown`), ox, oy)
    for (const slot of ORDER) {
      if (slot === '|hair') {
        draw(dst, char(`${hair}_front`), ox, oy)
        continue
      }
      for (const id of ids) {
        if (id.split('_')[0] !== slot) continue
        const name = nameFor(id, gender)
        if (name) piece(name)
      }
    }
  }
  const W = 444
  const H = 610
  const COLS = 8
  const blank = (w: number, h: number): Image => ({ width: w, height: h, rgba: new Uint8Array(w * h * 4).fill(236) })
  const ids = [...new Set(Object.keys(itemArt).filter((n) => !n.endsWith('_back')).map((n) => n.replace(/_(boy|girl)$/, '')))]
  const groupIds = (g: string) => ids.filter((id) => id.split('_')[0] === g)
  const genders = ['boy', 'girl'] as const

  if (!process.argv.includes('--legs') && !process.argv.includes('--outfits')) {
    for (const group of [...new Set(ids.map((id) => id.split('_')[0]))]) {
      if (onlyGroups && !onlyGroups.includes(group)) continue
      for (const gender of genders) {
        const list = groupIds(group)
        const sheet = blank(COLS * W, Math.ceil(list.length / COLS) * H)
        list.forEach((id, i) => dress(sheet, (i % COLS) * W, Math.floor(i / COLS) * H, gender, [id]))
        writeFileSync(join(outDir, `p_${group}_${gender}.png`), encodePng(sheet))
      }
    }
  }
  if (process.argv.includes('--legs')) {
    // 足もと（体の y 900〜1400）だけを、下の服（なし＋全部）× 靴（全部）で
    const top = Math.round((900 - CROP.y) * OUT_SCALE)
    const LH = Math.round((1400 - 900) * OUT_SCALE)
    const bottoms = ['', ...groupIds('bottom')]
    const shoes = groupIds('shoes')
    for (const gender of genders) {
      const sheet = blank(shoes.length * W, bottoms.length * LH)
      bottoms.forEach((b, r) =>
        shoes.forEach((s, c) => {
          const tile = blank(W, H)
          dress(tile, 0, 0, gender, ['top_adventure_tee', ...(b ? [b] : []), s])
          for (let y = 0; y < LH; y++) sheet.rgba.set(tile.rgba.subarray((top + y) * W * 4, (top + y + 1) * W * 4), ((r * LH + y) * sheet.width + c * W) * 4)
        }),
      )
      writeFileSync(join(outDir, `legs_${gender}.png`), encodePng(sheet))
    }
  }
  if (process.argv.includes('--outfits')) {
    // 全部の部分を着せる（決まった順で選ぶので、毎回同じ組み合わせ）
    const pick = (g: string, i: number) => {
      const list = groupIds(g)
      return list[(i * 7 + g.length * 3) % list.length]
    }
    const N = 24
    for (const gender of genders) {
      const sheet = blank(COLS * W, Math.ceil(N / COLS) * H)
      for (let i = 0; i < N; i++)
        dress(sheet, (i % COLS) * W, Math.floor(i / COLS) * H, gender, ['top', 'bottom', 'shoes', 'head', 'accessory', 'food'].map((g) => pick(g, i)))
      writeFileSync(join(outDir, `outfits_${gender}.png`), encodePng(sheet))
    }
  }
  console.log(`見本：${outDir}`)
}
