// キャラクターの絵の組み立て。体・顔・髪は GPT で作ったドット絵の画像（public/art/char/）、
// 服・帽子などの装備も、新しい絵（public/art/item/。import-items.ts が体に合わせて置いたもの）を重ねる。
// 新しい絵のない装備は、いままでのドット絵（16 × 22 の座標）を、新しい体のその部分に合わせて引きのばして重ねる。
// 兜の角など、viewBox の上にはみ出す絵もあるので、SVG は overflow を visible にする
// 座標は、これまでと同じ 16 × 22（viewBox）。画面の大きさや置き方は変えずに、絵だけが新しくなる
import type { PixelLayer } from '../../components/PixelArt'
import { toRuns } from '../../components/pixelSvg'
import { CHAR_ART, CHAR_ART_ALIAS, CHAR_ART_CROP } from '../../data/generated/charArt'
import { getItem, type ItemMaster } from '../../data/items'
import type { Character, EquipSlot, GenderId } from '../../domain/types'
import { buildCharacterLayers } from './characterLayers'
import { itemArtBox, itemArtName, itemArtUrl } from './itemArt'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from './sprites'

/** 元の画像（1024×1536）の 1 単位（viewBox の 1）＝ 50px。足もと（y=1368）を viewBox の下、真ん中（x=512）を横の真ん中に */
const UNIT = 50
const ORIGIN = { x: 512 - (CHARACTER_WIDTH / 2) * UNIT, y: 1368 - CHARACTER_HEIGHT * UNIT }

/** 古いドット絵の座標（列 c・行 r）を、新しい体の座標（px）に合わせる式（部分ごと） */
interface Fit {
  /** 列 c0 が x0px、1 列 sx px */
  c0: number
  x0: number
  sx: number
  r0: number
  y0: number
  sy: number
  /** この列の範囲だけを使う（古い絵の 1 列の袖は、新しい腕に合わないので消す） */
  cols?: [number, number]
}
type FitId = 'head' | 'torso' | 'cape' | 'bottom' | 'shoes'
const FITS: Record<FitId, Fit> = {
  // 頭：帽子（0〜7 行目）を、髪の幅に合わせる
  head: { c0: 2, x0: 219, sx: 49, r0: 0, y0: 285, sy: 46 },
  // 上半身：胴（4〜11 列目・13〜17 行目）を、タンクトップのところに。腕は新しい絵のまま見せる
  torso: { c0: 4, x0: 400, sx: 28, r0: 13, y0: 815, sy: 49, cols: [4, 11] },
  // マント（体の後ろ）：肩から広く
  cape: { c0: 2, x0: 270, sx: 40.4, r0: 13, y0: 815, sy: 57 },
  // 下半身（18〜19 行目）：腰からひざの下まで
  bottom: { c0: 4, x0: 375, sx: 34.4, r0: 18, y0: 1040, sy: 125, cols: [4, 11] },
  // 靴（20〜21 行目）：足
  shoes: { c0: 3, x0: 330, sx: 37, r0: 20, y0: 1290, sy: 40 },
}
const FIT_OF: Partial<Record<EquipSlot, FitId>> = {
  head: 'head',
  top: 'torso',
  accessory: 'torso',
  bottom: 'bottom',
  shoes: 'shoes',
}

/** 使わない列を透明にする */
function clipColumns(layer: PixelLayer, cols: [number, number] | undefined): PixelLayer {
  if (!cols) return layer
  const ox = layer.offsetX ?? 0
  return { ...layer, rows: layer.rows.map((row) => [...row].map((ch, x) => (x + ox < cols[0] || x + ox > cols[1] ? '.' : ch)).join('')) }
}

export type SceneLayer =
  | { kind: 'image'; href: string; x: number; y: number; width: number; height: number }
  /** 古いドット絵を、行列（viewBox の単位。x' = a·x + e、y' = d·y + f）で引きのばして描く */
  | { kind: 'pixels'; layer: PixelLayer; a: number; d: number; e: number; f: number }

const artUrl = (name: string) => `${import.meta.env.BASE_URL}art/char/${name}.png`
/** 画像の置き場所（viewBox の単位。すべての画像が同じ位置） */
const IMAGE_BOX = {
  x: (CHAR_ART_CROP.x - ORIGIN.x) / UNIT,
  y: (CHAR_ART_CROP.y - ORIGIN.y) / UNIT,
  width: CHAR_ART_CROP.w / UNIT,
  height: CHAR_ART_CROP.h / UNIT,
}
const image = (name: string): SceneLayer => ({ kind: 'image', href: artUrl(name), ...IMAGE_BOX })

function fitted(layer: PixelLayer, fit: Fit): SceneLayer {
  return {
    kind: 'pixels',
    layer,
    a: fit.sx / UNIT,
    d: fit.sy / UNIT,
    e: (fit.x0 - fit.c0 * fit.sx - ORIGIN.x) / UNIT,
    f: (fit.y0 - fit.r0 * fit.sy - ORIGIN.y) / UNIT,
  }
}

/** 新しい装備の絵（キャラの絵の左上からの px）を、viewBox の単位に */
function itemImage(name: string): SceneLayer {
  const box = itemArtBox(name)
  const k = 1 / CHAR_ART_CROP.scale / UNIT
  return { kind: 'image', href: itemArtUrl(name), x: IMAGE_BOX.x + box.x * k, y: IMAGE_BOX.y + box.y * k, width: box.w * k, height: box.h * k }
}

/**
 * 装備の前・後ろ。新しい絵があればそれ（男女で別の絵があれば、その性別の絵）、
 * なければ、いままでのドット絵（後ろはマントなど。上半身の式で引きのばす）
 */
function itemLayers(item: ItemMaster | undefined, part: 'front' | 'back', gender: GenderId): SceneLayer[] {
  if (item?.visual.kind !== 'outfit') return []
  const art = itemArtName(item.itemId, gender, part)
  if (art) return [itemImage(art)]
  // 新しい前の絵がある装備に、古い後ろの絵は重ねない（絵がちぐはぐになる）
  if (part === 'back' && itemArtName(item.itemId, gender, 'front')) return []
  const layer = part === 'front' ? item.visual.front : item.visual.back
  if (!layer) return []
  const fit = part === 'back' ? FITS.cape : FITS[FIT_OF[item.category] ?? 'torso']
  return [fitted(clipColumns(layer, fit.cols), fit)]
}

/** 新しい絵がそろっているか（そろっていなければ、いままでのドット絵で描く） */
function artNames(character: Character) {
  const { gender = 'boy', hairStyle, hairColor, skinTone, eyeColor } = character.appearance
  const hairKey = `${gender}_${hairStyle}`
  const hair = `hair_${CHAR_ART_ALIAS[hairKey] ?? hairKey}_${hairColor}`
  const names = { body: `body_${skinTone}`, face: `face_${gender}_${eyeColor}`, hairFront: `${hair}_front`, hairBack: `${hair}_back` }
  const ready = CHAR_ART.has(names.body) && CHAR_ART.has(names.face) && CHAR_ART.has(names.hairFront)
  return ready ? names : null
}

/** 靴は下の服の後ろ（ブーツの上のはしが、ズボンやスカートのすその中に入る） */
const FRONT_ORDER: readonly EquipSlot[] = ['shoes', 'bottom', 'top']
const OVER_HAIR_ORDER: readonly EquipSlot[] = ['head', 'accessory']

/** 食べ物の 1 ドットの大きさ（viewBox の単位。8 ドットで 3.6） */
const FOOD_SCALE = 0.45
/**
 * 右手（キャラクターから見て右＝画面の左）の位置（viewBox の単位）。
 * art：新しい体の絵の手のひら。pixels：いままでのドット絵の腕の先
 */
const RIGHT_HAND = { art: { x: 4.0, y: 15.7 }, pixels: { x: 3.5, y: 17.2 } } as const

/** 右手に持つ食べ物。手が絵の下の方に重なるように、少し上にずらす（新しい絵があれば、新しい体の右手に） */
function foodLayer(character: Character, hand: { x: number; y: number }, useArt = false): SceneLayer[] {
  const food = getItem(character.equipped.food)
  if (food?.visual.kind !== 'food') return []
  const art = useArt ? itemArtName(food.itemId, character.appearance.gender ?? 'boy', 'front') : undefined
  if (art) return [itemImage(art)]
  return [{ kind: 'pixels', layer: food.visual.sprite, a: FOOD_SCALE, d: FOOD_SCALE, e: hand.x - 4 * FOOD_SCALE, f: hand.y - 5 * FOOD_SCALE }]
}

/**
 * 描く順（下から）：装備の後ろ → 後ろ髪 → 体 → 顔 → 靴 → 下半身 → 上半身 → 前髪 → 頭 → アクセサリー → 右手の食べ物。
 * 背景とペットは、ここでは描かない（CharacterAvatar が描く）
 */
export function buildCharacterScene(character: Character): SceneLayer[] {
  const names = artNames(character)
  if (!names) {
    // 画像がない組み合わせは、いままでのドット絵
    return [
      ...buildCharacterLayers(character).map((layer): SceneLayer => ({ kind: 'pixels', layer, a: 1, d: 1, e: 0, f: 0 })),
      ...foodLayer(character, RIGHT_HAND.pixels),
    ]
  }
  const item = (slot: EquipSlot) => getItem(character.equipped[slot])
  const slots = Object.keys(character.equipped) as EquipSlot[]
  const gender = character.appearance.gender ?? 'boy'
  return [
    ...slots.flatMap((slot) => itemLayers(item(slot), 'back', gender)),
    ...(CHAR_ART.has(names.hairBack) ? [image(names.hairBack)] : []),
    image(names.body),
    image(names.face),
    ...FRONT_ORDER.flatMap((slot) => itemLayers(item(slot), 'front', gender)),
    image(names.hairFront),
    ...OVER_HAIR_ORDER.flatMap((slot) => itemLayers(item(slot), 'front', gender)),
    ...foodLayer(character, RIGHT_HAND.art, true),
  ]
}

/** 色の文字列として安全な値だけを通す */
const safeColor = (color: string) => (/^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#000')
const num = (n: number) => Math.round(n * 1000) / 1000

/** 地図のピンなど、React の外で描くときの SVG の文字列 */
export function characterSvgString(character: Character, size: { width: number; height: number }): string {
  const body = buildCharacterScene(character)
    .map((l) => {
      if (l.kind === 'image') {
        return `<image href="${l.href}" x="${num(l.x)}" y="${num(l.y)}" width="${num(l.width)}" height="${num(l.height)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
      }
      const rects = toRuns(l.layer)
        .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="1" fill="${safeColor(r.color)}"/>`)
        .join('')
      return `<g transform="matrix(${num(l.a)} 0 0 ${num(l.d)} ${num(l.e)} ${num(l.f)})">${rects}</g>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CHARACTER_WIDTH} ${CHARACTER_HEIGHT}" width="${size.width}" height="${size.height}" overflow="visible" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`
}
