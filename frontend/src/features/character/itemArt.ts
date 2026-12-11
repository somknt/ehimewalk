// 装備・ペット・背景の新しいドット絵（scripts/art/import-items.ts が作った public/art/item・pet・bg）を使うための小さな関数。
// 絵がないアイテムは、いままでのドット絵（items.ts の visual）で描く
import type { CSSProperties } from 'react'
import { BG_ART, ITEM_ART, PET_ART } from '../../data/generated/itemArt'
import type { ItemMaster } from '../../data/items'
import type { GenderId } from '../../domain/types'

const base = import.meta.env.BASE_URL

/** 装備の絵の名前（男女で別の絵があればそれ、なければ共通の絵）。絵がなければ undefined */
export function itemArtName(itemId: string, gender: GenderId, part: 'front' | 'back'): string | undefined {
  const names = part === 'back' ? [`${itemId}_back`] : [`${itemId}_${gender}`, itemId]
  return names.find((name) => name in ITEM_ART)
}

/** 装備の絵の位置と大きさ（キャラの絵 public/art/char の左上からの px） */
export const itemArtBox = (name: string) => ITEM_ART[name]
export const itemArtUrl = (name: string) => `${base}art/item/${name}.png`

/** ペットの絵（なければ undefined） */
export function petArt(itemId: string): { url: string; w: number; h: number } | undefined {
  const size = PET_ART[itemId]
  return size ? { url: `${base}art/pet/${itemId}.png`, ...size } : undefined
}

/** 背景の見た目（絵があれば絵、まだ読みこめていないときや絵がないときは、いままでの色） */
export function backgroundStyle(item: ItemMaster | undefined): CSSProperties | undefined {
  if (item?.visual.kind !== 'background') return undefined
  if (!BG_ART.has(item.itemId)) return { background: item.visual.css }
  return {
    background: `url("${base}art/bg/${item.itemId}.png") center / cover no-repeat, ${item.visual.css}`,
    imageRendering: 'pixelated',
  }
}
