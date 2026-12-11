import type { CSSProperties } from 'react'
import { PixelArt } from '../../components/PixelArt'
import type { ItemMaster } from '../../data/items'
import { petArt } from './itemArt'

/** ペットの絵（新しい絵があればそれを、なければいままでの 8 × 8 のドット絵）。大きさは style で決める */
export function PetSprite({ pet, className, style, label }: { pet: ItemMaster; className?: string; style?: CSSProperties; label?: string }) {
  if (pet.visual.kind !== 'pet') return null
  const art = petArt(pet.itemId)
  if (art) {
    return (
      <img
        src={art.url}
        alt={label ?? ''}
        aria-hidden={label ? undefined : true}
        draggable={false}
        className={className}
        // 足もとをそろえて、縦横の比はそのまま
        style={{ objectFit: 'contain', objectPosition: 'bottom', imageRendering: 'pixelated', ...style }}
      />
    )
  }
  return <PixelArt width={8} height={8} layers={[pet.visual.sprite]} label={label} className={className} style={style} />
}
