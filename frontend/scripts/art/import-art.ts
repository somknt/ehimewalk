// GPT で作ったドット絵（docs/art/sources/）から、キャラクターの体・顔・髪の画像を作る。
//   npx jiti scripts/art/import-art.ts   （frontend で実行）
// - 体（4 つの肌の色）は同じ位置に描かれているので、そのまま使う
// - 基準のキャラ（base_boy・base_girl）は、頭身と、顔・髪の大きさの見本。絵そのものは使わない
// - 顔は顔の画像（face_*.png。口もそのまま）を、基準のキャラの顔と同じ大きさ・位置にする。目の色は茶色の目から作る（黒・緑・女の子の青）
// - 髪は髪のシートから切り出して、てっぺんの幅と上のはしを、基準のキャラの髪に合わせる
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

// ---- 基準のキャラ（base_boy・base_girl）から、顔と髪を取り出す ----
// 体の画像（body_light）と同じ位置に描かれているので、ちがう画素が「顔と髪」。
// 顔の範囲の中で、上から見て肌が出てきたあとのものを顔、それより上（前髪）とまわりを髪にする
const bodyLight = solidify(load('body_light.png'))
const px = (img: Image, x: number, y: number) => img.rgba.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)
const dist = (a: Uint8Array, b: Uint8Array) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])
/** 顔の範囲（目・まゆ・ほっぺ・口があるところ） */
const FACE_BOX = { x0: 340, x1: 684, y0: 520, y1: 800 }
/** 目の下のはし（これより下のほっぺ・口は、目の色を変えない） */
const EYE_BOTTOM = 712
/** 髪・顔を探す範囲（頭のまわり） */
const HEAD_BOX = { x0: 120, x1: 904, y0: 180, y1: 880 }

function splitBase(name: string, dy: number): { face: Image; hair: Image } {
  const base = solidify(load(name))
  const face = blank()
  const hair = blank()
  for (let x = HEAD_BOX.x0; x <= HEAD_BOX.x1; x++) {
    let seenSkin = false
    for (let y = HEAD_BOX.y0; y <= HEAD_BOX.y1; y++) {
      const p = px(base, x, y)
      if (p[3] < 128) continue
      const by = y + dy
      const body = by >= 0 && by < FRAME.h ? px(bodyLight, x, by) : null
      const same = body && body[3] > 128 && dist(p, body) < 60
      const inFace = x >= FACE_BOX.x0 && x <= FACE_BOX.x1 && y >= FACE_BOX.y0 && y <= FACE_BOX.y1
      if (same) {
        // 体と同じ。肌の色なら、ここから下は顔
        if (body![0] + body![1] + body![2] > 400) seenSkin = true
        continue
      }
      // 首から下で、体とちがうのは、髪のすそだけ（髪の色の画素）
      if (y > 800 && !isHairColor(p)) continue
      const toFace = inFace && seenSkin
      // 顔に入れるのは、目・まゆ・口・ほっぺの赤みだけ（肌のかげは入れない。ほかの肌の色の体に重ねるため）
      if (toFace && isSkinShade(p)) continue
      // 目より下は、口とほっぺの赤みだけ（あごのふちの白い線や、髪のすそのはしは入れない）
      if (toFace && y > EYE_BOTTOM && !isBlush(p) && (isWhitish(p) || x < MOUTH_X.x0 || x > MOUTH_X.x1)) continue
      // 口より下（あごのふち）は、体の線をそのまま使う
      if (toFace && y > MOUTH_X.y1) continue
      // 髪に入れるのは、髪の色だけ（耳や顔のふちの肌の色は入れない）
      if (!toFace && (!isHairColor(p) || isSkinColor(p))) continue
      // 耳のかげ（体の肌の上にある、肌に近い色）も髪に入れない。ほかの肌の色の体に重ねると浮くため
      if (!toFace && body && body[3] > 128 && dist(p, body) < 120 && isSkinShade(p)) continue
      // 髪と肌のさかいめの、肌に近い明るい色（髪の茶色より黄みが強い）。ぬり分けると白い線になる
      if (!toFace && p[0] + p[1] + p[2] > 260 && p[1] > p[0] * 0.68) continue
      const target = toFace ? face : hair
      target.rgba.set(p, (y * FRAME.w + x) * 4)
    }
  }
  return { face, hair: dropSmallBits(dropLoneOutline(hair)) }
}
/** 髪のかたまりから離れた、小さい切れはし（肩の線のずれなど）をけす */
function dropSmallBits(img: Image, min = 1500): Image {
  const W = img.width
  const H = img.height
  const seen = new Uint8Array(W * H)
  const out: Image = { ...img, rgba: new Uint8Array(img.rgba) }
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || img.rgba[start * 4 + 3] < 128) continue
    const group: number[] = []
    const stack = [start]
    seen[start] = 1
    while (stack.length) {
      const i = stack.pop()!
      group.push(i)
      const x = i % W
      const y = (i - x) / W
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          const j = ny * W + nx
          if (seen[j] || img.rgba[j * 4 + 3] < 128) continue
          seen[j] = 1
          stack.push(j)
        }
    }
    if (group.length < min) for (const i of group) out.rgba.fill(0, i * 4, i * 4 + 4)
  }
  return out
}
/**
 * 髪の色（ふちどりより明るい色）が近くにない、ふちどりだけの画素をけす。
 * 基準のキャラの耳や肩の線が、体の線と少しずれて残ったもの（重ねると線が二重になったり、すき間が見えたりする）
 */
function dropLoneOutline(img: Image): Image {
  const R = 14
  const W = img.width
  const fill = new Uint8Array(W * img.height)
  for (let i = 0; i < W * img.height; i++) {
    const a = img.rgba[i * 4 + 3]
    if (a >= 128 && img.rgba[i * 4] + img.rgba[i * 4 + 1] + img.rgba[i * 4 + 2] > 180) fill[i] = 1
  }
  const out: Image = { ...img, rgba: new Uint8Array(img.rgba) }
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (img.rgba[i * 4 + 3] < 128 || fill[i]) continue
      let near = false
      for (let yy = Math.max(0, y - R); yy <= Math.min(img.height - 1, y + R) && !near; yy++)
        for (let xx = Math.max(0, x - R); xx <= Math.min(W - 1, x + R); xx++)
          if (fill[yy * W + xx]) { near = true; break }
      if (!near) out.rgba.fill(0, i * 4, i * 4 + 4)
    }
  }
  return out
}
/** 口があるところ（横のはば・下のはし） */
const MOUTH_X = { x0: 440, x1: 584, y1: 772 }
/** ほっぺのピンクか */
function isBlush(p: Uint8Array): boolean {
  return p[0] > 200 && p[2] >= p[1] - 10 && p[0] - p[1] > 30
}
/** 白っぽい色か */
function isWhitish(p: Uint8Array): boolean {
  return p[0] > 200 && p[1] > 200 && p[2] > 200
}
/** 肌やそのかげの色か（ほっぺのピンクは除く） */
function isSkinShade(p: Uint8Array): boolean {
  const blush = p[0] > 200 && p[2] >= p[1] - 10
  return !blush && p[0] > 150 && p[1] > 100 && p[0] - p[2] > 40
}
/** 肌の色か（明るいはだ色） */
function isSkinColor(p: Uint8Array): boolean {
  return p[0] > 200 && p[1] > 140
}
/** 茶色の髪の画素か（ふちどりの焦げ茶もふくむ） */
function isHairColor(p: Uint8Array): boolean {
  const [r, g, b] = p
  return r >= g && g >= b && r - b > 25
}

// 基準のキャラは、体の画像と少し上下にずれて描かれている（体の y = 基準のキャラの y + dy）
const BASE_DY = { boy: 2, girl: -2 }
const baseParts = { boy: splitBase('base_boy.png', BASE_DY.boy), girl: splitBase('base_girl.png', BASE_DY.girl) }

// ---- 顔（顔の画像を使う。口もそのまま。大きさと位置は、基準のキャラの顔に合わせる） ----
/** 男の子・女の子の顔の画像。irisMinR：茶色のひとみの赤の下限（ひとみのふちや、まつげの焦げ茶より明るい） */
const FACE_SRC = {
  boy: { file: 'face_boy_brown.png', irisMinR: 45 },
  girl: { file: 'face_girl_brown.png', irisMinR: 80 },
} as const
/** 目の色。file があるものは、その顔の画像を使う（男の子の青い目） */
const EYES: Record<string, { tone: [number, number, number] | null; file?: Partial<Record<'boy' | 'girl', string>> }> = {
  brown: { tone: null },
  black: { tone: [44, 40, 52] },
  blue: { tone: [36, 84, 176], file: { boy: 'face_blue.png' } },
  green: { tone: [44, 128, 60] },
}
const isWhite = (p: Uint8Array) => p[0] > 220 && p[1] > 220 && p[2] > 220
/** 茶色のひとみを、ほかの色にする（目の白い光のまわりだけ。まゆ・口・ほっぺは変えない） */
function recolorEyes(src: Image, tone: [number, number, number] | null, irisMinR: number): Image {
  if (!tone) return src
  const img: Image = { ...src, rgba: new Uint8Array(src.rgba) }
  // 目の白い光の範囲から、目の高さを決める（ひとみは光より少し下まである）
  let wy0 = img.height
  let wy1 = 0
  for (let i = 0; i < img.width * img.height; i++) {
    if (img.rgba[i * 4 + 3] < 128 || !isWhite(img.rgba.subarray(i * 4, i * 4 + 3))) continue
    const y = Math.floor(i / img.width)
    wy0 = Math.min(wy0, y)
    wy1 = Math.max(wy1, y)
  }
  // ひとみのいちばん多い色を、明るさの基準にする
  const irisPx: number[] = []
  for (let y = wy0; y <= wy1 + 30; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4
      const [r, , b, a] = img.rgba.subarray(i, i + 4)
      if (a >= 128 && r >= irisMinR && r < 200 && r - b >= 20) irisPx.push(i)
    }
  }
  const ref = irisPx.reduce((s, i) => s + img.rgba[i] + img.rgba[i + 1] + img.rgba[i + 2], 0) / Math.max(1, irisPx.length)
  for (const i of irisPx) {
    const k = (img.rgba[i] + img.rgba[i + 1] + img.rgba[i + 2]) / ref
    img.rgba.set([Math.min(255, tone[0] * k), Math.min(255, tone[1] * k), Math.min(255, tone[2] * k), 255], i)
  }
  return img
}
/** 顔の画像を、基準のキャラの顔（まゆの上から口の下まで）と同じ大きさ・位置にする */
function fitFace(src: Image, gender: 'boy' | 'girl'): Image {
  const b = extent(src)
  const ref = extent(baseParts[gender].face)
  ref.y0 += BASE_DY[gender]
  ref.y1 += BASE_DY[gender]
  const sx = (ref.x1 - ref.x0 + 1) / (b.x1 - b.x0 + 1)
  const sy = (ref.y1 - ref.y0 + 1) / (b.y1 - b.y0 + 1)
  const scale = (sx + sy) / 2
  const out = blank()
  const w = (b.x1 - b.x0 + 1) * scale
  const h = (b.y1 - b.y0 + 1) * scale
  paste(out, src, b, scale, Math.round((ref.x0 + ref.x1 + 1) / 2 - w / 2), Math.round((ref.y0 + ref.y1 + 1) / 2 - h / 2))
  return out
}
for (const gender of ['boy', 'girl'] as const) {
  for (const [id, eye] of Object.entries(EYES)) {
    const own = eye.file?.[gender]
    const src = own ? solidify(load(own)) : recolorEyes(solidify(load(FACE_SRC[gender].file)), eye.tone, FACE_SRC[gender].irisMinR)
    save(`face_${gender}_${id}`, fitFace(src, gender))
  }
}

/** 茶色の髪を、ほかの色にする（明るさの段はそのまま。焦げ茶のふちどりは変えない） */
const HAIR_TONES: Record<string, [number, number, number]> = {
  black: [70, 62, 82],
  brown: [0, 0, 0],
  mikan: [243, 152, 0],
  blonde: [240, 204, 120],
  seto: [76, 195, 217],
  pink: [244, 163, 192],
}
function recolorHair(src: Image, color: string): Image {
  if (color === 'brown') return src
  const tone = HAIR_TONES[color]
  const img: Image = { ...src, rgba: new Uint8Array(src.rgba) }
  // 茶色のいちばん多い色（中間の明るさ）を基準にする
  const MID = mainBrightness(img)
  for (let i = 0; i < img.width * img.height; i++) {
    const [r, g, b, a] = img.rgba.subarray(i * 4, i * 4 + 4)
    if (a < 128 || r + g + b < 150) continue
    const k = (r + g + b) / MID
    // 暗いところは色を暗く、明るいところ（つや）は白に少しだけ近づける（色がとばないように）
    const shade = (c: number) => (k <= 1 ? c * k : c + (255 - c) * Math.min(1, (k - 1) * 0.45))
    img.rgba.set([Math.round(shade(tone[0])), Math.round(shade(tone[1])), Math.round(shade(tone[2])), 255], i * 4)
  }
  return img
}
/** いちばん多い色の明るさ（r+g+b。焦げ茶のふちどりは除く） */
function mainBrightness(img: Image): number {
  const count = new Map<number, number>()
  for (let i = 0; i < img.width * img.height; i++) {
    if (img.rgba[i * 4 + 3] < 128) continue
    const s = img.rgba[i * 4] + img.rgba[i * 4 + 1] + img.rgba[i * 4 + 2]
    if (s < 150) continue
    const k = Math.round(s / 10) * 10
    count.set(k, (count.get(k) ?? 0) + 1)
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 238
}
/** 髪の画像の、はしの位置（ほかの髪型の大きさを、基準のキャラの髪に合わせるため） */
function extent(img: Image): Box {
  const b: Box = { x0: img.width, y0: img.height, x1: 0, y1: 0, n: 0 }
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++)
      if (img.rgba[(y * img.width + x) * 4 + 3] > 128) {
        b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y)
      }
  return b
}
const BASE_HAIR = { boy: extent(baseParts.boy.hair), girl: extent(baseParts.girl.hair) }

// ---- 髪 ----
// sheet：シートのファイル、front／back：塊の番号（上の段の左から 0, 1, …）、recolor：茶色の髪を塗りかえて作る色
// fillEars：耳の穴（白）を髪の色でうめる（穴の位置が体の耳とずれているシート用）
type HairPick = { sheet: string; front: number; back?: number; recolor?: HairColor; fillEars?: boolean }
const COLORS = ['black', 'brown', 'mikan', 'blonde', 'seto', 'pink'] as const
type HairColor = (typeof COLORS)[number]
const HAIR: Record<string, Record<HairColor, HairPick>> = {
  boy_short: {
    black: { sheet: 'hair_boy_short.png', front: 0 },
    brown: { sheet: 'hair_boy_short.png', front: 1 },
    mikan: { sheet: 'hair_boy_short.png', front: 2 },
    blonde: { sheet: 'hair_boy_short.png', front: 3 },
    seto: { sheet: 'hair_boy_short.png', front: 4 },
    pink: { sheet: 'hair_boy_short.png', front: 5 },
  },
  boy_bob: {
    black: { sheet: 'hair_boy_bob.png', front: 0, back: 1 },
    brown: { sheet: 'hair_boy_bob.png', front: 2, back: 3 },
    mikan: { sheet: 'hair_boy_bob.png', front: 4, back: 5 },
    blonde: { sheet: 'hair_boy_bob.png', front: 6, back: 7 },
    seto: { sheet: 'hair_boy_bob.png', front: 8, back: 9 },
    pink: { sheet: 'hair_boy_bob.png', front: 10, back: 11 },
  },
  // 耳が見えるショート（黒・茶はひとつ目のシート、ほかの 4 色はふたつ目のシート）
  girl_short: {
    black: { sheet: 'hair_girl_short.png', front: 4, back: 5, fillEars: true },
    brown: { sheet: 'hair_girl_short.png', front: 6, back: 7, fillEars: true },
    mikan: { sheet: 'hair_girl_short_2.png', front: 0, back: 4 },
    blonde: { sheet: 'hair_girl_short_2.png', front: 1, back: 5 },
    seto: { sheet: 'hair_girl_short_2.png', front: 2, back: 6 },
    pink: { sheet: 'hair_girl_short_2.png', front: 3, back: 7 },
  },
  // ボブ（黒は、茶色のボブを塗りかえる）
  girl_bob: {
    black: { sheet: 'hair_girl_bob.png', front: 0, back: 1, fillEars: true, recolor: 'black' },
    brown: { sheet: 'hair_girl_bob.png', front: 0, back: 1, fillEars: true },
    mikan: { sheet: 'hair_girl_bob.png', front: 2, back: 3, fillEars: true },
    blonde: { sheet: 'hair_girl_bob.png', front: 4, back: 5, fillEars: true },
    seto: { sheet: 'hair_girl_bob.png', front: 6, back: 7, fillEars: true },
    pink: { sheet: 'hair_girl_long_1.png', front: 0, back: 1, fillEars: true },
  },
  // ロング（黒・茶・みかん・金は hair_long_2、瀬戸の青・ピンクは hair_long_1）
  girl_long: {
    black: { sheet: 'hair_long_2.png', front: 0, back: 4 },
    brown: { sheet: 'hair_long_2.png', front: 1, back: 5 },
    mikan: { sheet: 'hair_long_2.png', front: 2, back: 6 },
    blonde: { sheet: 'hair_long_2.png', front: 3, back: 7 },
    seto: { sheet: 'hair_long_1.png', front: 2, back: 6 },
    pink: { sheet: 'hair_long_1.png', front: 3, back: 7 },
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
/** 頭のてっぺんの部分（上から frac の高さまで）の左右のはし。前髪の大きさは、ここの幅で合わせる（横にはねた毛先で変わらないように） */
function crown(img: Image, box: Box, frac = 0.35): { x0: number; x1: number } {
  const y1 = box.y0 + Math.round((box.y1 - box.y0) * frac)
  let x0 = box.x1
  let x1 = box.x0
  for (let y = box.y0; y <= y1; y++)
    for (let x = box.x0; x <= box.x1; x++)
      if (img.rgba[(y * img.width + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
  return { x0, x1 }
}
/** 耳が見えるところの白（シートの背景の白が残ったもの）をけす */
function dropWhite(img: Image): Image {
  for (let i = 0; i < img.width * img.height; i++) {
    const [r, g, b, a] = img.rgba.subarray(i * 4, i * 4 + 4)
    if (a >= 128 && r > 215 && g > 215 && b > 215 && Math.max(r, g, b) - Math.min(r, g, b) < 30) img.rgba.fill(0, i * 4, i * 4 + 4)
  }
  return img
}
/** 白っぽい灰色（耳の穴の白と、そのふち）を、髪のいちばん多い色でうめる */
function fillEars(img: Image): Image {
  const count = new Map<number, number>()
  for (let i = 0; i < img.width * img.height; i++) {
    const [r, g, b, a] = img.rgba.subarray(i * 4, i * 4 + 4)
    if (a < 128 || r + g + b < 150) continue
    const k = (r << 16) | (g << 8) | b
    count.set(k, (count.get(k) ?? 0) + 1)
  }
  const main = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  for (let i = 0; i < img.width * img.height; i++) {
    const [r, g, b, a] = img.rgba.subarray(i * 4, i * 4 + 4)
    if (a >= 128 && Math.min(r, g, b) >= 120 && Math.max(r, g, b) - Math.min(r, g, b) < 45)
      img.rgba.set([main >> 16, (main >> 8) & 255, main & 255, 255], i * 4)
  }
  return img
}
/** 髪型ごとの合わせ方。like：どちらの基準のキャラの髪に合わせるか、width：てっぺんの幅を基準の何倍にするか、dy：上下のずれ */
const FIT_TO: Record<string, { like: 'boy' | 'girl'; width: number; dy?: number }> = {
  boy_short: { like: 'boy', width: 1 },
  boy_bob: { like: 'girl', width: 1 },
  girl_short: { like: 'girl', width: 1 },
  girl_bob: { like: 'girl', width: 1 },
  girl_long: { like: 'girl', width: 1, dy: -12 },
}
for (const [style, colors] of Object.entries(HAIR)) {
  const fit = FIT_TO[style]
  const g = fit.like
  const refBox = BASE_HAIR[g]
  const ref = crown(baseParts[g].hair, refBox)
  const top = refBox.y0 + BASE_DY[g] + (fit.dy ?? 0)
  const centerX = (ref.x0 + ref.x1 + 1) / 2
  for (const color of COLORS) {
    const pick = colors[color]
    const { img, boxes } = sheet(pick.sheet)
    const front = boxes[pick.front]
    const fc = crown(img, front)
    const scale = ((ref.x1 - ref.x0 + 1) * fit.width) / (fc.x1 - fc.x0 + 1)
    const place = (box: Box, y: number) => {
      const c = crown(img, box)
      const out = blank()
      paste(out, img, box, scale, Math.round(centerX - ((c.x0 + c.x1 + 1) / 2 - box.x0) * scale), Math.round(y))
      const clean = dropWhite(pick.fillEars ? fillEars(out) : out)
      return pick.recolor ? recolorHair(clean, pick.recolor) : clean
    }
    save(`hair_${style}_${color}_front`, place(front, top))
    if (pick.back !== undefined) {
      // 後ろ髪は、前髪とシートで上のはしがそろっているので、同じ高さに置く
      save(`hair_${style}_${color}_back`, place(boxes[pick.back], top))
    }
  }
}
void HEAD_TOP
void HAIR_TOP
void FACE_TOP
void BODY_DOT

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
