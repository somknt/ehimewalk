// GPT が描いたスプライトシート（docs/art/sheets/sheet_NN.png）を、1 枚ずつに切り抜く。
//   npx jiti scripts/art/cut-sprite-sheets.ts   （frontend で実行）
// - シートの大きさがちがっても、横 4 × 縦 2 に等分して切る
// - マゼンタに近い色を透明にする（背景のマスはそのまま）
// - 書き出し先：frontend/public/art/（sheets.json の file）。保存していないシートは飛ばす
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodePng, encodePng, type Image } from './png'

const here = dirname(fileURLToPath(import.meta.url))
const docDir = join(here, '..', '..', '..', 'docs', 'art')
const outDir = join(here, '..', '..', 'public', 'art')

interface SheetsJson {
  sheet: { w: number; h: number; cols: number; rows: number }
  cell: { w: number; h: number }
  key: string
  sheets: { id: string; cells: { index: number; file: string; keyOut: boolean }[] }[]
}
const data = JSON.parse(readFileSync(join(docDir, 'sheets.json'), 'utf8')) as SheetsJson
const key = [parseInt(data.key.slice(1, 3), 16), parseInt(data.key.slice(3, 5), 16), parseInt(data.key.slice(5, 7), 16)]

/** マゼンタらしい色か（赤と青が強く、緑が弱い。にじんだ色も拾う） */
function isKey(r: number, g: number, b: number): boolean {
  const near = Math.abs(r - key[0]) + Math.abs(g - key[1]) + Math.abs(b - key[2]) < 120
  return near || (r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 90)
}

function crop(src: Image, x0: number, y0: number, w: number, h: number, keyOut: boolean): Image {
  const rgba = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = ((y0 + y) * src.width + (x0 + x)) * 4
      const d = (y * w + x) * 4
      const [r, g, b, a] = src.rgba.subarray(s, s + 4)
      if (keyOut && (a < 128 || isKey(r, g, b))) continue
      rgba.set([r, g, b, 255], d)
    }
  }
  return { width: w, height: h, rgba }
}

let cut = 0
let skipped = 0
for (const sheet of data.sheets) {
  const path = join(docDir, 'sheets', `${sheet.id}.png`)
  if (!existsSync(path)) {
    skipped++
    continue
  }
  const img = decodePng(readFileSync(path))
  const cw = Math.floor(img.width / data.sheet.cols)
  const ch = Math.floor(img.height / data.sheet.rows)
  for (const cell of sheet.cells) {
    const i = cell.index - 1
    const piece = crop(img, (i % data.sheet.cols) * cw, Math.floor(i / data.sheet.cols) * ch, cw, ch, cell.keyOut)
    const out = join(outDir, cell.file)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, encodePng(piece))
    cut++
  }
  console.log(`${sheet.id}: ${sheet.cells.length} 枚（${img.width}×${img.height}）`)
}
console.log(`切り抜いた画像 ${cut} 枚。まだ保存していないシート ${skipped}`)
