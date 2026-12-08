// みかんポイント：歩数でたまる（100 歩 = 1）。中・大スポットの限定アイテムと交換する。
// サーバーの値（supabase/migrations/012_mikan_points.sql の private.exchange_price）と同じにする
import type { Rarity } from './types'
import { STEPS_PER_POINT } from './points'

/** 限定アイテムの交換に使うみかんポイント（レア度ごと。2026-12-04 決定） */
export const EXCHANGE_PRICES: Record<Rarity, number> = { N: 200, R: 300, SR: 600, SSR: 1000 }

export function exchangePrice(rarity: Rarity): number {
  return EXCHANGE_PRICES[rarity]
}

/** あと何ポイント・何歩で交換できるか */
export function exchangeShortfall(price: number, points: number): { points: number; steps: number } {
  const short = Math.max(0, price - points)
  return { points: short, steps: short * STEPS_PER_POINT }
}

export const MIKAN_POINT_UNIT = 'みかんポイント'
