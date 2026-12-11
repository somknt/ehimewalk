import { useMemo } from 'react'
import { PixelArt, type PixelLayer } from '../../components/PixelArt'
import type { ItemMaster } from '../../data/items'
import type { GenderId } from '../../domain/types'
import { backgroundStyle, itemArtBox, itemArtName, itemArtUrl, petArt } from './itemArt'
import { PetSprite } from './PetSprite'
import { BODY_OFFSET_Y, BODY_ROWS, CHARACTER_HEIGHT, CHARACTER_WIDTH } from './sprites'

/** 衣装を着せて見せるための、色のない体 */
const MANNEQUIN: PixelLayer = { rows: BODY_ROWS, offsetY: BODY_OFFSET_Y, palette: { O: '#cfc6bd', S: '#f1ece6' } }
/** 拡大表示の最小範囲（ドット） */
const MIN_VIEW = 12

/** 色のあるドットの範囲 */
function bounds(layers: PixelLayer[]) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const layer of layers) {
    layer.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue
        const px = x + (layer.offsetX ?? 0)
        const py = y + (layer.offsetY ?? 0)
        minX = Math.min(minX, px)
        maxX = Math.max(maxX, px)
        minY = Math.min(minY, py)
        maxY = Math.max(maxY, py)
      }
    })
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null
}

/** アイテムの部分を中心にした正方形の表示範囲 */
function focusViewBox(layers: PixelLayer[]) {
  const b = bounds(layers)
  if (!b) return { x: (CHARACTER_WIDTH - CHARACTER_HEIGHT) / 2, y: 0, width: CHARACTER_HEIGHT, height: CHARACTER_HEIGHT }
  const size = Math.min(CHARACTER_HEIGHT, Math.max(MIN_VIEW, b.maxX - b.minX + 3, b.maxY - b.minY + 3))
  const cx = (b.minX + b.maxX + 1) / 2
  const cy = (b.minY + b.maxY + 1) / 2
  return { x: cx - size / 2, y: Math.min(Math.max(0, cy - size / 2), CHARACTER_HEIGHT - size), width: size, height: size }
}

/** 新しい装備の絵（後ろの絵があれば後ろに重ねて）を、正方形の中に収める */
function NewItemArt({ names, size }: { names: string[]; size: number }) {
  const boxes = names.map(itemArtBox)
  const x0 = Math.min(...boxes.map((b) => b.x))
  const y0 = Math.min(...boxes.map((b) => b.y))
  const x1 = Math.max(...boxes.map((b) => b.x + b.w))
  const y1 = Math.max(...boxes.map((b) => b.y + b.h))
  const side = Math.max(x1 - x0, y1 - y0) * 1.08
  const vx = (x0 + x1) / 2 - side / 2
  const vy = (y0 + y1) / 2 - side / 2
  return (
    <svg viewBox={`${vx} ${vy} ${side} ${side}`} style={{ width: size, height: size }} aria-hidden="true" focusable="false">
      {names.map((name, i) => (
        <image
          key={name}
          href={itemArtUrl(name)}
          x={boxes[i].x}
          y={boxes[i].y}
          width={boxes[i].w}
          height={boxes[i].h}
          preserveAspectRatio="none"
          style={{ imageRendering: 'pixelated' }}
        />
      ))}
    </svg>
  )
}

/**
 * アイテム単体の絵。新しい絵があればそれを（男女で別の絵がある服は gender の絵）、
 * なければ、いままでのドット絵（衣装はマネキンに着せ、その部分を拡大する）
 */
export function ItemThumbnail({ item, size = 64, gender = 'boy' }: { item: ItemMaster; size?: number; gender?: GenderId }) {
  const newArt = useMemo(() => {
    const { visual } = item
    if (visual.kind !== 'outfit' && visual.kind !== 'food') return null
    const front = itemArtName(item.itemId, gender, 'front')
    if (!front) return null
    const back = visual.kind === 'outfit' ? itemArtName(item.itemId, gender, 'back') : undefined
    return back ? [back, front] : [front]
  }, [item, gender])
  const art = useMemo(() => {
    const { visual } = item
    if (visual.kind === 'outfit') {
      const itemLayers = [...(visual.back ? [visual.back] : []), visual.front]
      const layers = [...(visual.back ? [visual.back] : []), MANNEQUIN, visual.front]
      return { width: CHARACTER_WIDTH, height: CHARACTER_HEIGHT, layers, viewBox: focusViewBox(itemLayers) }
    }
    if (visual.kind === 'pet' || visual.kind === 'food') return { width: 8, height: 8, layers: [visual.sprite], viewBox: undefined }
    return null
  }, [item])

  if (newArt) return <NewItemArt names={newArt} size={size} />
  if (item.visual.kind === 'pet' && petArt(item.itemId)) return <PetSprite pet={item} style={{ width: size, height: size, objectPosition: 'center' }} />
  if (!art) {
    // 背景は絵（なければ色見本）を表示する
    return <div aria-hidden="true" className="rounded-lg border-2 border-ink/30" style={{ width: size, height: size, ...backgroundStyle(item) }} />
  }
  return (
    <PixelArt width={art.width} height={art.height} layers={art.layers} viewBox={art.viewBox} style={{ width: size, height: size }} />
  )
}
