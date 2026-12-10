// GPT で作ったドット絵（docs/art/sources/）から、キャラクターの体・顔・髪の画像を作る。
//   npx jiti scripts/art/import-art.ts   （frontend で実行）
// - 体（4 つの肌の色）は同じ位置に描かれているので、そのまま使う
// - 顔と髪は、ドットの大きさを体（1 点 18px）にそろえて拡大・縮小し、体の頭の位置に置く
// - 口は描かない決まりなので、顔の口は消す。目の色は茶色の目から作る（黒・青・緑）
// - できた画像は frontend/public/art/char/（キャラの枠を切り出して 1/2 にしたもの）。一覧は src/data/generated/charArt.ts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodePng, encodePng, type Image } from './png'

const here = dirname(fileURLToPath(import.meta.url))
const srcDir = join(here, '..', '..', '..', 'docs', 'art', 'sources')
const outDir = join(here, '..', '..', 'public', 'art', 'char')
const listFile = join(here, '..', '..', 'src', 'data', 'generated', 'charArt.ts')

// ---- 体の位置（sources/body_*.png の 1024×1536 の中） ----
const FRAME = { w: 1024, h: 1536 }
const BODY_DOT = 18
const HEAD_TOP = 431
const CENTER_X = 512
/** 前髪の上のはし（頭のてっぺんより少し上） */
const HAIR_TOP = 355
/** 顔（まゆの上）の位置 */
const FACE_TOP = 565
/** 書き出す範囲（キャラと、帽子のぶんの余白）と縮小 */
export const CROP = { x: 68, y: 180, w: 888, h: 1220 }
const OUT_SCALE = 0.5

const load = (name: string) => decodePng(readFileSync(join(srcDir, name)))
const blank = (): Image => ({ width: FRAME.w, height: FRAME.h, rgba: new Uint8Array(FRAME.w * FRAME.h * 4) })

/** 半透明のふちを消す（ドット絵らしく、くっきりさせる） */
function solidify(img: Image): Image {
  const rgba = new Uint8Array(img.rgba)
  for (let i = 0; i < img.width * img.height; i++) {
    const a = rgba[i * 4 + 3]
    const white = rgba[i * 4] > 240 && rgba[i * 4 + 1] > 240 && rgba[i * 4 + 2] > 240
    rgba[i * 4 + 3] = a > 128 && !(white && a < 250) ? 255 : 0
  }
  return { ...img, rgba }
}

interface Box { x0: number; y0: number; x1: number; y1: number; n: number }

/** つながった塊（小さいかけらは、囲む塊にまとめる）。上の段から、左から順に並べる */
function pieces(img: Image): Box[] {
  const { width: W, height: H, rgba } = img
  const solid = (i: number) => rgba[i * 4 + 3] > 128
  const seen = new Uint8Array(W * H)
  const all: Box[] = []
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !solid(i)) continue
    const stack = [i]
    seen[i] = 1
    const b: Box = { x0: W, y0: H, x1: 0, y1: 0, n: 0 }
    while (stack.length) {
      const j = stack.pop()!
      const x = j % W
      const y = (j / W) | 0
      b.n++
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y)
      if (x > 0 && !seen[j - 1] && solid(j - 1)) { seen[j - 1] = 1; stack.push(j - 1) }
      if (x < W - 1 && !seen[j + 1] && solid(j + 1)) { seen[j + 1] = 1; stack.push(j + 1) }
      if (y > 0 && !seen[j - W] && solid(j - W)) { seen[j - W] = 1; stack.push(j - W) }
      if (y < H - 1 && !seen[j + W] && solid(j + W)) { seen[j + W] = 1; stack.push(j + W) }
    }
    all.push(b)
  }
  const big = all.filter((b) => b.n > 1500)
  for (const s of all.filter((b) => b.n <= 1500)) {
    const host = big.find((b) => s.x0 >= b.x0 - 12 && s.x1 <= b.x1 + 12 && s.y0 >= b.y0 - 12 && s.y1 <= b.y1 + 12)
    if (host) { host.x0 = Math.min(host.x0, s.x0); host.y0 = Math.min(host.y0, s.y0); host.x1 = Math.max(host.x1, s.x1); host.y1 = Math.max(host.y1, s.y1) }
  }
  return big.sort((a, b) => (Math.abs(a.y0 - b.y0) > 60 ? a.y0 - b.y0 : a.x0 - b.x0))
}

/** 塊を拡大・縮小して、FRAME の (x, y) を左上にして貼る（ニアレストネイバー） */
function paste(dst: Image, src: Image, box: Box, scale: number, x: number, y: number) {
  const w = Math.round((box.x1 - box.x0 + 1) * scale)
  const h = Math.round((box.y1 - box.y0 + 1) * scale)
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const sx = box.x0 + Math.floor(xx / scale)
      const sy = box.y0 + Math.floor(yy / scale)
      const si = (sy * src.width + sx) * 4
      if (src.rgba[si + 3] < 128) continue
      const dx = x + xx
      const dy = y + yy
      if (dx < 0 || dy < 0 || dx >= dst.width || dy >= dst.height) continue
      dst.rgba.set(src.rgba.subarray(si, si + 4), (dy * dst.width + dx) * 4)
    }
  }
}

/** 書き出す（キャラの枠を切り出して縮小） */
const written: string[] = []
function save(name: string, img: Image) {
  const w = Math.round(CROP.w * OUT_SCALE)
  const h = Math.round(CROP.h * OUT_SCALE)
  const rgba = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = CROP.x + Math.floor((x + 0.5) / OUT_SCALE)
      const sy = CROP.y + Math.floor((y + 0.5) / OUT_SCALE)
      const si = (sy * img.width + sx) * 4
      rgba.set(img.rgba.subarray(si, si + 4), (y * w + x) * 4)
    }
  }
  const file = join(outDir, `${name}.png`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, encodePng({ width: w, height: h, rgba }))
  written.push(name)
}

rmSync(outDir, { recursive: true, force: true })

// ---- 体 ----
for (const skin of ['light', 'medium', 'tan', 'deep']) save(`body_${skin}`, solidify(load(`body_${skin}.png`)))

// ---- 顔（口を消し、目の色を変える） ----
const EYES: Record<string, [number, number, number] | null> = {
  brown: null,
  black: [58, 50, 62],
  blue: [42, 96, 182],
  green: [52, 128, 62],
}
function face(src: Image, eye: [number, number, number] | null): Image {
  const img = solidify(src)
  const boxes = pieces(img)
  const all = boxes.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: 0 }))
  // 口：まん中の下にある、横長の暗い塊
  const midX = (all.x0 + all.x1) / 2
  for (const b of boxes) {
    const cx = (b.x0 + b.x1) / 2
    if (Math.abs(cx - midX) < 60 && b.y0 > all.y0 + (all.y1 - all.y0) * 0.6) {
      for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) img.rgba[(y * img.width + x) * 4 + 3] = 0
    }
  }
  // 目の色：茶色のひとみ（ふちどりより明るく、赤みがある色。ほっぺのピンクは除く）
  if (eye) {
    for (let i = 0; i < img.width * img.height; i++) {
      const [r, g, b, a] = img.rgba.subarray(i * 4, i * 4 + 4)
      if (a < 128 || r > 200 || r < 70 || r - g < 20 || b > g + 10) continue
      const k = (r + g + b) / (110 + 60 + 40)
      img.rgba.set([Math.min(255, eye[0] * k), Math.min(255, eye[1] * k), Math.min(255, eye[2] * k), 255], i * 4)
    }
  }
  const out = blank()
  const scale = BODY_DOT / 24
  const w = (all.x1 - all.x0 + 1) * scale
  paste(out, img, all, scale, Math.round(CENTER_X - w / 2), FACE_TOP)
  return out
}
const faceSrc = { boy: load('face_boy_brown.png'), girl: load('face_girl_brown.png') }
for (const gender of ['boy', 'girl'] as const) for (const [id, eye] of Object.entries(EYES)) save(`face_${gender}_${id}`, face(faceSrc[gender], eye))

// ---- 髪 ----
// sheet：シートのファイル、dot：そのシートのドットの大きさ、front／back：塊の番号（上の段の左から 0, 1, …）
type HairPick = { sheet: string; dot: number; front: number; back?: number }
const COLORS = ['black', 'brown', 'mikan', 'blonde', 'seto', 'pink'] as const
type HairColor = (typeof COLORS)[number]
const HAIR: Record<string, Record<HairColor, HairPick>> = {
  boy_short: {
    black: { sheet: 'hair_boy_short.png', dot: 12, front: 0 },
    brown: { sheet: 'hair_boy_short.png', dot: 12, front: 1 },
    mikan: { sheet: 'hair_boy_short.png', dot: 12, front: 2 },
    blonde: { sheet: 'hair_boy_short.png', dot: 12, front: 3 },
    seto: { sheet: 'hair_boy_short.png', dot: 12, front: 4 },
    pink: { sheet: 'hair_boy_short.png', dot: 12, front: 5 },
  },
  boy_bob: {
    black: { sheet: 'hair_boy_bob.png', dot: 8, front: 0, back: 1 },
    brown: { sheet: 'hair_boy_bob.png', dot: 8, front: 2, back: 3 },
    mikan: { sheet: 'hair_boy_bob.png', dot: 8, front: 4, back: 5 },
    blonde: { sheet: 'hair_boy_bob.png', dot: 8, front: 6, back: 7 },
    seto: { sheet: 'hair_boy_bob.png', dot: 8, front: 8, back: 9 },
    pink: { sheet: 'hair_boy_bob.png', dot: 8, front: 10, back: 11 },
  },
  girl_short: {
    black: { sheet: 'hair_girl_long_2.png', dot: 12, front: 6 },
    brown: { sheet: 'hair_girl_long_2.png', dot: 12, front: 7 },
    mikan: { sheet: 'hair_girl_short.png', dot: 12.5, front: 0 },
    blonde: { sheet: 'hair_girl_short.png', dot: 12.5, front: 1 },
    seto: { sheet: 'hair_girl_short.png', dot: 12.5, front: 2 },
    pink: { sheet: 'hair_girl_short.png', dot: 12.5, front: 3 },
  },
  girl_bob: {
    black: { sheet: 'hair_girl_long_1.png', dot: 12.5, front: 2, back: 3 },
    brown: { sheet: 'hair_girl_bob.png', dot: 12.5, front: 0, back: 1 },
    mikan: { sheet: 'hair_girl_bob.png', dot: 12.5, front: 2, back: 3 },
    blonde: { sheet: 'hair_girl_bob.png', dot: 12.5, front: 4, back: 5 },
    seto: { sheet: 'hair_girl_bob.png', dot: 12.5, front: 6, back: 7 },
    pink: { sheet: 'hair_girl_long_1.png', dot: 12.5, front: 0, back: 1 },
  },
  girl_long: {
    black: { sheet: 'hair_long_black.png', dot: 9, front: 17, back: 18 },
    brown: { sheet: 'hair_girl_long_1.png', dot: 12.5, front: 4, back: 5 },
    mikan: { sheet: 'hair_girl_long_1.png', dot: 12.5, front: 6, back: 7 },
    blonde: { sheet: 'hair_girl_long_2.png', dot: 12, front: 0, back: 1 },
    seto: { sheet: 'hair_girl_long_2.png', dot: 12, front: 2, back: 3 },
    pink: { sheet: 'hair_girl_long_2.png', dot: 12, front: 4, back: 5 },
  },
}
/** 男の子のロングは、女の子のロングと同じ絵を使う */
const ALIAS: Record<string, string> = { boy_long: 'girl_long' }

const sheets = new Map<string, { img: Image; boxes: Box[] }>()
function sheet(name: string) {
  if (!sheets.has(name)) {
    const img = solidify(load(name))
    sheets.set(name, { img, boxes: pieces(img) })
  }
  return sheets.get(name)!
}
for (const [style, colors] of Object.entries(HAIR)) {
  for (const color of COLORS) {
    const pick = colors[color]
    const { img, boxes } = sheet(pick.sheet)
    const scale = BODY_DOT / pick.dot
    const front = boxes[pick.front]
    const fw = (front.x1 - front.x0 + 1) * scale
    const fx = Math.round(CENTER_X - fw / 2)
    const out = blank()
    paste(out, img, front, scale, fx, HAIR_TOP)
    save(`hair_${style}_${color}_front`, out)
    if (pick.back !== undefined) {
      // 後ろ髪は、前髪とシートで同じ高さに並んでいるので、上のはしと真ん中をそろえる
      const back = boxes[pick.back]
      const bw = (back.x1 - back.x0 + 1) * scale
      const outBack = blank()
      paste(outBack, img, back, scale, Math.round(CENTER_X - bw / 2), Math.round(HAIR_TOP + (back.y0 - front.y0) * scale))
      save(`hair_${style}_${color}_back`, outBack)
    }
  }
}
void HEAD_TOP

writeFileSync(
  listFile,
  [
    '// import-art.ts が docs/art/sources から作ったファイル（手で直さない）',
    '/** キャラクターのドット絵の画像（public/art/char/ の名前）。ここにある画像だけを使う */',
    `export const CHAR_ART: ReadonlySet<string> = new Set(${JSON.stringify(written, null, 1)})`,
    '/** 別の髪型の絵を使うもの（男の子のロングは女の子のロング） */',
    `export const CHAR_ART_ALIAS: Readonly<Record<string, string>> = ${JSON.stringify(ALIAS)}`,
    `/** 画像の大きさ（すべて同じ。同じ位置に重ねる） */`,
    `export const CHAR_ART_SIZE = { width: ${Math.round(CROP.w * OUT_SCALE)}, height: ${Math.round(CROP.h * OUT_SCALE)} }`,
    '/** 元の 1024×1536 の座標から、画像の座標にする（服のドット絵を重ねるため） */',
    `export const CHAR_ART_CROP = ${JSON.stringify({ ...CROP, scale: OUT_SCALE })}`,
    '',
  ].join('\n'),
)
console.log(`書き出し ${written.length} 枚`)
