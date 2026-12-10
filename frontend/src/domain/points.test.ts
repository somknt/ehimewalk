import { describe, expect, it } from 'vitest'
import sql023 from '../../../supabase/migrations/023_gacha_duplicate_mikan.sql?raw'
import { GACHA_DUPLICATE_COINS, GACHA_DUPLICATE_MIKAN } from '../data/items'
import { pointsForSteps, pointsShortForGacha, pointsToAward } from './points'

describe('ガチャの重複のみかんポイント', () => {
  it('サーバー（023）と同じ値', () => {
    const fromSql = Object.fromEntries([...sql023.matchAll(/when '(N|R|SR|SSR)' then (\d+)/g)].map((m) => [m[1], Number(m[2])]))
    expect(fromSql).toEqual(GACHA_DUPLICATE_MIKAN)
  })
})

describe('歩数のみかんポイント', () => {
  it('100歩につき1みかんポイント（端数は切り捨て）', () => {
    expect(pointsForSteps(99)).toBe(0)
    expect(pointsForSteps(100)).toBe(1)
    expect(pointsForSteps(10_000)).toBe(100)
    expect(pointsForSteps(60_550)).toBe(605)
  })

  it('1日の上限は無い（10,000歩を超えても100歩ごとに1ポイント）', () => {
    expect(pointsForSteps(12_000)).toBe(120)
    expect(pointsForSteps(30_055)).toBe(300)
  })

  it('付与済みとの差分だけを付与する（二重付与しない）', () => {
    expect(pointsToAward(10_000, 0)).toBe(100)
    expect(pointsToAward(10_000, 100)).toBe(0)
    expect(pointsToAward(15_500, 100)).toBe(55)
    // 歩数が減ってもマイナスにはならない
    expect(pointsToAward(5000, 100)).toBe(0)
  })

  it('不正な歩数は0ポイント', () => {
    expect(pointsForSteps(Number.NaN)).toBe(0)
    expect(pointsForSteps(-100)).toBe(0)
  })

  it('ガチャの不足コインと、重複時のレア度別の変換コイン（初期設定）', () => {
    expect(pointsShortForGacha(49)).toBe(1)
    expect(pointsShortForGacha(50)).toBe(0)
    // ウルトラレアは 2026-12-10 に 50 → 100（024）
    expect(GACHA_DUPLICATE_COINS).toEqual({ N: 5, R: 15, SR: 30, SSR: 100 })
    // 重複のときは、コインに足してみかんポイントも（2026-12-10 決定）
    expect(GACHA_DUPLICATE_MIKAN).toEqual({ N: 2, R: 5, SR: 15, SSR: 50 })
  })
})
