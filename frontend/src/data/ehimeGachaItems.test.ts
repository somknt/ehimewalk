import { describe, expect, it } from 'vitest'
import sql from '../../../supabase/migrations/022_ehime_gacha_items.sql?raw'
import type { PixelLayer } from '../components/PixelArt'
import { buildCharacterScene } from '../features/character/characterScene'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../features/character/sprites'
import { EHIME_GACHA_ITEMS } from './ehimeGachaItems'
import { ITEMS, NORMAL_GACHA_POOL } from './items'

/** SQL の (item_id, 名前, 種類, レア度, 'gacha', …) の行 */
const sqlRows = [...sql.matchAll(/\('([a-z0-9_]+)', '([^']+)', '([a-z]+)', '(N|R|SR|SSR)', 'gacha'/g)].map((m) => ({
  itemId: m[1],
  name: m[2],
  category: m[3],
  rarity: m[4],
}))

function layersOf(itemId: string): { layer: PixelLayer; width: number }[] {
  const visual = ITEMS.get(itemId)!.visual
  if (visual.kind === 'outfit') return [visual.front, ...(visual.back ? [visual.back] : [])].map((layer) => ({ layer, width: CHARACTER_WIDTH }))
  if (visual.kind === 'pet' || visual.kind === 'food') return [{ layer: visual.sprite, width: 8 }]
  return []
}

describe('ガチャの愛媛のアイテム', () => {
  it('28 種あり、ガチャは全部で 43 種', () => {
    expect(EHIME_GACHA_ITEMS).toHaveLength(28)
    expect(NORMAL_GACHA_POOL).toHaveLength(43)
    expect(new Set(EHIME_GACHA_ITEMS.map((i) => i.itemId)).size).toBe(28)
  })

  it('食べ物は 8 種で、どれも 8 × 8 の絵', () => {
    const foods = EHIME_GACHA_ITEMS.filter((i) => i.category === 'food')
    expect(foods).toHaveLength(8)
    expect(foods.every((i) => i.visual.kind === 'food')).toBe(true)
  })

  it('絵の行の長さがそろっている（衣装 16・ペットと食べ物 8）', () => {
    for (const item of EHIME_GACHA_ITEMS) {
      for (const { layer, width } of layersOf(item.itemId)) {
        for (const row of layer.rows) expect(row, `${item.itemId}: ${row}`).toHaveLength(width)
        if (width === 8) expect(layer.rows, item.itemId).toHaveLength(8)
        // 使う文字には色がある（'.' は透明。服の S は首で、ほかの服と同じく体の色を見せるため色を付けない）
        for (const ch of new Set(layer.rows.join(''))) {
          if (ch === '.' || (width === CHARACTER_WIDTH && ch === 'S' && !layer.palette.S)) continue
          expect(layer.palette[ch], `${item.itemId}: ${ch}`).toBeTruthy()
        }
      }
    }
  })

  it('サーバー（022）と item_id・名前・種類・レア度が同じ', () => {
    expect(sqlRows).toEqual(EHIME_GACHA_ITEMS.map(({ itemId, name, category, rarity }) => ({ itemId, name, category, rarity })))
  })
})

describe('食べ物を右手に持つ', () => {
  const base = { name: 'テスト', appearance: { gender: 'boy', hairStyle: 'short', hairColor: 'brown', skinTone: 'light', eyeColor: 'brown' } } as const

  it('装備すると、いちばん上に、新しい食べ物の絵を右手（左半分）に小さく描き、キャラクターの枠からはみ出さない', () => {
    const scene = buildCharacterScene({ ...base, equipped: { top: 'top_adventure_tee', food: 'food_mikan' } })
    const last = scene.at(-1)!
    expect(last.kind).toBe('image')
    if (last.kind !== 'image') return
    expect(last.href).toContain('art/item/food_mikan.png')
    expect(last.width).toBeLessThan(CHARACTER_WIDTH / 4)
    expect(last.x).toBeGreaterThanOrEqual(0)
    expect(last.x + last.width).toBeLessThanOrEqual(CHARACTER_WIDTH / 2)
    expect(last.y + last.height).toBeLessThanOrEqual(CHARACTER_HEIGHT)
  })

  it('食べ物がなければ描かない', () => {
    const withFood = buildCharacterScene({ ...base, equipped: { food: 'food_mikan' } })
    const without = buildCharacterScene({ ...base, equipped: {} })
    expect(withFood.length).toBe(without.length + 1)
  })
})
