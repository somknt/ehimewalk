import { describe, expect, it } from 'vitest'
import { GACHA_DUPLICATE_COINS } from '../data/items'
import { pointsForSteps, pointsShortForGacha, pointsToAward } from './points'

describe('歩数のみかんポイント', () => {
  it('10歩につき1みかんポイント（端数は切り捨て）', () => {
    expect(pointsForSteps(9)).toBe(0)
    expect(pointsForSteps(10)).toBe(1)
    expect(pointsForSteps(1000)).toBe(100)
    expect(pointsForSteps(6055)).toBe(605)
  })

  it('1日の上限は無い（10,000歩を超えても10歩ごとに1ポイント）', () => {
    expect(pointsForSteps(12_000)).toBe(1200)
    expect(pointsForSteps(30_055)).toBe(3005)
  })

  it('付与済みとの差分だけを付与する（二重付与しない）', () => {
    expect(pointsToAward(1000, 0)).toBe(100)
    expect(pointsToAward(1000, 100)).toBe(0)
    expect(pointsToAward(1550, 100)).toBe(55)
    // 歩数が減ってもマイナスにはならない
    expect(pointsToAward(500, 100)).toBe(0)
  })

  it('不正な歩数は0ポイント', () => {
    expect(pointsForSteps(Number.NaN)).toBe(0)
    expect(pointsForSteps(-100)).toBe(0)
  })

  it('ガチャの不足コインと、重複時のレア度別の変換コイン（初期設定）', () => {
    expect(pointsShortForGacha(49)).toBe(1)
    expect(pointsShortForGacha(50)).toBe(0)
    expect(GACHA_DUPLICATE_COINS).toEqual({ N: 5, R: 15, SR: 30, SSR: 50 })
  })
})
