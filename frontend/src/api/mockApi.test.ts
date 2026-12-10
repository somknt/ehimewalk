import { beforeEach, describe, expect, it } from 'vitest'
import { getItem, NORMAL_GACHA_POOL } from '../data/items'
import { toJstDateKey } from '../domain/date'
import type { DailySteps, DateKey } from '../domain/types'
import { BROKEN_STORAGE_KEY, MemoryStorage, MockGameApi, STORAGE_KEY } from './mockApi'
import type { StepDataProvider } from './stepProviders/types'
import { ApiError } from './types'

/** 2026-11-11 12:00 JST */
const NOW = new Date('2026-11-11T03:00:00Z')
const TODAY = toJstDateKey(NOW)

/** テスト用の歩数（日付ごとに値を決められる） */
class FixedStepProvider implements StepDataProvider {
  readonly source = 'demo' as const
  steps: Record<DateKey, number> = {}
  async isAvailable() {
    return true
  }
  async getDailySteps(from: DateKey, to: DateKey): Promise<DailySteps[]> {
    return Object.entries(this.steps)
      .filter(([date]) => date >= from && date <= to)
      .map(([date, steps]) => ({ date, steps }))
  }
}

/** 決まった値を順番に返す乱数 */
const sequence = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}

let storage: MemoryStorage
let provider: FixedStepProvider

const createApi = (random = sequence(0, 0)) =>
  new MockGameApi({ storage, provider, latencyMs: 0, random, now: () => NOW, enableDemoTools: true })

/** 歩数を設定して同期する（歩数でもらえるのはみかんポイント。100 歩 = 1） */
async function earn(api: MockGameApi, steps: number) {
  provider.steps[TODAY] = steps
  return api.syncSteps()
}

/** 所持コインを決まった額だけ増やす（歩数ではコインが増えないため、保存データに管理者の調整として足す） */
async function fund(api: MockGameApi, coins: number) {
  await api.syncSteps() // 保存データを作る
  const db = JSON.parse(storage.getItem(STORAGE_KEY)!) as { balance: number; transactions: unknown[] }
  db.balance += coins
  db.transactions.push({ transactionId: crypto.randomUUID(), amount: coins, reason: 'admin_adjustment', createdAt: NOW.toISOString() })
  storage.setItem(STORAGE_KEY, JSON.stringify(db))
}

beforeEach(() => {
  storage = new MemoryStorage()
  provider = new FixedStepProvider()
})

describe('歩数とみかんポイント', () => {
  it('10,000歩で100みかんポイント獲得でき、コインは増えない', async () => {
    const api = createApi()
    const result = await earn(api, 10_000)
    expect(result.awardedPoints).toBe(100)
    expect(await api.getPointBalance()).toMatchObject({ mikanPoints: 100, todayStepPoints: 100, balance: 0 })
  })

  it('同じ歩数を再同期してもみかんポイントが二重付与されない', async () => {
    const api = createApi()
    await earn(api, 12_345)
    expect((await api.syncSteps()).awardedPoints).toBe(0)
    expect((await api.getPointBalance()).mikanPoints).toBe(123)
    // 増えた分だけ付与される
    expect((await earn(api, 20_000)).awardedPoints).toBe(77)
    expect((await api.getPointBalance()).mikanPoints).toBe(200)
  })

  it('同時に同期しても二重付与されない', async () => {
    const api = createApi()
    provider.steps[TODAY] = 30_000
    await Promise.all([api.syncSteps(), api.syncSteps(), api.syncSteps()])
    expect((await api.getPointBalance()).mikanPoints).toBe(300)
  })

  it('みかんポイントは再読み込み（新しいインスタンス）後も保持される', async () => {
    await earn(createApi(), 50_000)
    expect((await createApi().getPointBalance()).mikanPoints).toBe(500)
  })

  it('前の版の保存データ（みかんポイントが無い）の歩数には、さかのぼって付けない', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        profile: { userId: 'u-3', createdAt: '2026-11-01T00:00:00.000Z' },
        stepRecords: { [TODAY]: { date: TODAY, steps: 5000, source: 'demo', syncTimestamp: NOW.toISOString(), verification: 'excluded' } },
        stepAwards: { [TODAY]: 50 },
        transactions: [{ transactionId: 't1', amount: 50, reason: 'step_reward', refKey: TODAY, createdAt: NOW.toISOString() }],
        balance: 50,
      }),
    )
    const api = createApi()
    // 保存済みの 5,000 歩はいまの規則（100 歩 = 1）で付与済みとして扱う
    expect((await earn(api, 5000)).awardedPoints).toBe(0)
    expect((await earn(api, 5300)).awardedPoints).toBe(3)
    expect(await api.getPointBalance()).toMatchObject({ balance: 50, mikanPoints: 3 })
  })

  it('10 歩 = 1 の規則で保存したデータは、付与済みの数を 100 歩 = 1 に直して読み込む', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        profile: { userId: 'u-4', createdAt: '2026-11-01T00:00:00.000Z' },
        stepRecords: { [TODAY]: { date: TODAY, steps: 3192, source: 'demo', syncTimestamp: NOW.toISOString(), verification: 'excluded' } },
        stepAwards: {},
        // 3,192 歩で 319 ポイント付与済み（stepsPerMikanPoint が無い = 10 歩 = 1 の頃のデータ）
        stepMikanAwards: { [TODAY]: 319 },
        transactions: [],
        balance: 0,
        mikanPoints: 319,
      }),
    )
    const api = createApi()
    // 付与済みは floor(319 * 10 / 100) = 31、持っているポイントも 10 分の 1（319 → 31）になる
    expect(await api.getPointBalance()).toMatchObject({ mikanPoints: 31, todayStepPoints: 31 })
    expect((await earn(api, 3192)).awardedPoints).toBe(0)
    expect((await earn(api, 3300)).awardedPoints).toBe(2)
    expect(await api.getPointBalance()).toMatchObject({ mikanPoints: 33, todayStepPoints: 33 })
  })
})

describe('ガチャ', () => {
  it('50ポイントで1回引け、獲得したアイテムが保存される', async () => {
    const api = createApi()
    await fund(api, 50)
    const result = await api.drawGacha()
    expect(result).toMatchObject({ isDuplicate: false, cost: 50, refund: 0, balance: 0 })
    expect(getItem(result.itemId)?.acquisitionType).toBe('gacha')
    const inventory = await createApi().getInventory()
    expect(inventory.map((i) => i.itemId)).toContain(result.itemId)
  })

  it('50ポイント未満では引けず、残高もアイテムも変わらない', async () => {
    const api = createApi()
    await fund(api, 49)
    const before = await api.getInventory()
    await expect(api.drawGacha()).rejects.toMatchObject({ code: 'insufficient_points' })
    await expect(api.drawGacha()).rejects.toBeInstanceOf(ApiError)
    expect((await api.getPointBalance()).balance).toBe(49)
    expect(await api.getInventory()).toEqual(before)
  })

  it.each([
    ['N', 0.1, 5, 2],
    ['R', 0.7, 15, 5],
    ['SR', 0.95, 30, 15],
    ['SSR', 0.995, 100, 50],
  ] as const)('重複した %s は所持数を増やさず、%s の乱数で %i コインに変換し、みかんポイントを %i 足す', async (rarity, roll, coins, mikan) => {
    const api = createApi(sequence(roll, 0)) // 毎回同じアイテムが出る
    await fund(api, 100)
    const mikanBefore = (await api.getPointBalance()).mikanPoints
    const first = await api.drawGacha()
    expect(getItem(first.itemId)?.rarity).toBe(rarity)
    expect(first).toMatchObject({ isDuplicate: false, refund: 0, mikanRefund: 0 })
    const second = await api.drawGacha()
    expect(second.itemId).toBe(first.itemId)
    expect(second).toMatchObject({ isDuplicate: true, refund: coins, mikanRefund: mikan, balance: 100 - 50 - 50 + coins })
    const owned = (await api.getInventory()).filter((i) => i.itemId === first.itemId)
    expect(owned).toHaveLength(1)
    // 再読み込みしても残高は同じ（コインも、みかんポイントも）
    const reloaded = await createApi().getPointBalance()
    expect(reloaded.balance).toBe(coins)
    expect(reloaded.mikanPoints).toBe(mikanBefore + mikan)
  })

  it('連打しても残高がマイナスにならない', async () => {
    const api = createApi(sequence(0.5))
    await fund(api, 70) // 70 コイン → 1 回だけ引ける
    const results = await Promise.allSettled([api.drawGacha(), api.drawGacha(), api.drawGacha()])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect((await api.getPointBalance()).balance).toBe(20)
  })

  it('乱数に応じて各レアリティのアイテムが出る', async () => {
    const rarities = new Set<string>()
    for (const roll of [0.1, 0.7, 0.95, 0.995]) {
      const api = createApi(sequence(roll, 0))
      await fund(api, 50)
      rarities.add(getItem((await api.drawGacha()).itemId)!.rarity)
      storage = new MemoryStorage()
    }
    expect([...rarities].sort()).toEqual(['N', 'R', 'SR', 'SSR'])
  })
})

describe('着せ替え', () => {
  it('初期衣装を所持・装備した状態で始まる', async () => {
    const character = await createApi().getCharacter()
    expect(character.equipped).toEqual({
      top: 'top_adventure_tee',
      bottom: 'bottom_denim',
      shoes: 'shoes_travel_boots',
      background: 'bg_seto_sea',
    })
  })

  it('所持アイテムを装備・解除でき、再読み込み後も保持される', async () => {
    const api = createApi()
    await fund(api, 50)
    const { itemId } = await api.drawGacha()
    const slot = getItem(itemId)!.category
    expect((await api.equipItem(slot, itemId)).equipped[slot]).toBe(itemId)
    expect((await createApi().getCharacter()).equipped[slot]).toBe(itemId)
    expect((await api.equipItem('background', null)).equipped.background).toBeUndefined()
    expect((await createApi().getCharacter()).equipped.background).toBeUndefined()
  })

  it('持っていないアイテム・違うスロットには装備できない', async () => {
    const api = createApi()
    const notOwned = NORMAL_GACHA_POOL.find((i) => i.rarity === 'SSR')!
    await expect(api.equipItem(notOwned.category, notOwned.itemId)).rejects.toMatchObject({ code: 'item_not_owned' })
    await expect(api.equipItem('head', 'top_adventure_tee')).rejects.toMatchObject({ code: 'invalid_slot' })
    expect((await api.getCharacter()).equipped.top).toBe('top_adventure_tee')
  })
})

describe('残高の通知（ヘッダーと各画面で同じ残高を表示するため）', () => {
  it('歩数の付与・ガチャ・重複変換・デモ操作のたびに新しい残高を通知する', async () => {
    const api = createApi()
    const seen: [number, number][] = []
    const off = api.onBalanceChange((b) => seen.push([b.balance, b.mikanPoints]))
    await earn(api, 10_000) // みかんポイント +100
    await api.syncSteps() // 変化なし → 通知しない
    await fund(api, 100) // 保存データを直接変える（通知しない）
    await api.drawGacha() // -50
    await api.drawGacha() // -50 +5（重複）。みかんポイントも +2（N の重複）
    await api.demo!.addCoins(100)
    off()
    await api.demo!.addCoins(100) // 解除後は通知されない
    expect(seen).toEqual([
      [0, 100],
      [50, 100],
      [5, 102],
      [105, 102],
    ])
  })
})

describe('デモ操作（開発モード）', () => {
  it('デモ操作を無効にすると api.demo は null（本番ビルドの状態）', () => {
    expect(new MockGameApi({ storage, provider, latencyMs: 0, enableDemoTools: false }).demo).toBeNull()
  })

  it('+100 / +500 / +1,000 コインを追加でき、履歴と残高が再読み込み後も残る', async () => {
    const api = createApi()
    await api.demo!.addCoins(100)
    await api.demo!.addCoins(500)
    const balance = await api.demo!.addCoins(1000)
    expect(balance.balance).toBe(1600)
    const reloaded = createApi()
    expect((await reloaded.getPointBalance()).balance).toBe(1600)
    const history = await reloaded.demo!.getHistory()
    expect(history.map((h) => [h.kind, h.amount])).toEqual([
      ['coins', 1000],
      ['coins', 500],
      ['coins', 100],
    ])
    const stored = JSON.parse(storage.getItem(STORAGE_KEY)!) as { transactions: { reason: string; amount: number }[] }
    expect(stored.transactions.filter((t) => t.reason === 'demo_grant').map((t) => t.amount)).toEqual([100, 500, 1000])
  })

  it('決められた量以外は追加できない', async () => {
    const api = createApi()
    await expect(api.demo!.addCoins(999 as 100)).rejects.toMatchObject({ code: 'demo_unavailable' })
    await expect(api.demo!.addSteps(123 as 100)).rejects.toMatchObject({ code: 'demo_unavailable' })
  })

  it('歩数を追加すると今日の歩数が増え、100歩につき1みかんポイント付与される', async () => {
    const api = createApi()
    provider.steps[TODAY] = 20_500
    await api.syncSteps() // 205 ポイント
    const result = await api.demo!.addSteps(10_000)
    expect(result).toMatchObject({ todaySteps: 30_500, awardedPoints: 100, balance: { balance: 0, mikanPoints: 305, todayStepPoints: 305 } })
    const [record] = await api.getStepRecords(TODAY, TODAY)
    // デモ操作で追加した歩数は別に記録する
    expect(record).toMatchObject({ steps: 30_500, demoAddedSteps: 10_000, source: 'demo' })
  })

  it('同期し直しても追加した歩数は残り、みかんポイントは二重付与されない', async () => {
    const api = createApi()
    provider.steps[TODAY] = 1000
    await api.demo!.addSteps(5000)
    expect((await api.getPointBalance()).mikanPoints).toBe(60)
    await api.syncSteps()
    await api.syncSteps()
    expect((await api.getPointBalance()).mikanPoints).toBe(60)
    expect((await api.getStepRecords(TODAY, TODAY))[0].steps).toBe(6000)
    // 元の歩数が増えたときは、その差分だけ付与される
    provider.steps[TODAY] = 1500
    expect((await api.syncSteps()).awardedPoints).toBe(5)
  })

  it('1日の上限は無く、10,000歩を超えても100歩ごとに付与する', async () => {
    const api = createApi()
    for (let i = 0; i < 3; i++) await api.demo!.addSteps(5000)
    const balance = await api.getPointBalance()
    expect(balance).toMatchObject({ balance: 0, mikanPoints: 150, todayStepPoints: 150 })
    expect((await api.getStepRecords(TODAY, TODAY))[0].steps).toBe(15_000)
    const history = await api.demo!.getHistory()
    expect(history.map((h) => h.awardedCoins)).toEqual([50, 50, 50])
  })

  it('デモ操作で足した歩数は、正式ランキングの対象外として記録する', async () => {
    const api = createApi()
    await api.demo!.addSteps(1000)
    expect((await api.getStepRecords(TODAY, TODAY))[0].verification).toBe('excluded')
    expect((await api.getRanking('all')).me.excludedReason).toBe('demo_data')
  })

  it('実際の歩数データ（デモ以外）にはデモの歩数を追加できない', async () => {
    const real: StepDataProvider = { source: 'healthkit', isAvailable: async () => true, getDailySteps: async () => [] }
    const api = new MockGameApi({ storage, provider: real, latencyMs: 0, now: () => NOW, enableDemoTools: true })
    await expect(api.demo!.addSteps(1000)).rejects.toMatchObject({ code: 'demo_unavailable' })
    expect((await api.getPointBalance()).balance).toBe(0)
  })
})

describe('保存データ', () => {
  it('JSONとして読めないデータは退避してから初期化し、異常終了しない', async () => {
    storage.setItem(STORAGE_KEY, '{not json')
    const api = createApi()
    expect((await api.getPointBalance()).balance).toBe(0)
    expect(storage.getItem(BROKEN_STORAGE_KEY)).toBe('{not json')
    expect((await api.getCharacter()).name).toBe('ミカ')
  })

  it('形が壊れたデータは、壊れた項目だけ初期値に戻す', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        profile: { userId: 'u-1', username: 42 },
        character: { name: '', appearance: { hairColor: 'rainbow' }, equipped: { top: 'no_such_item', head: 'head_golden_crown' } },
        stepRecords: null,
        stepAwards: { [TODAY]: 'x' },
        transactions: 'oops',
        balance: 'abc',
        inventory: { top_mikan_tee: 1, unknown_item: 1 },
      }),
    )
    const api = createApi()
    const [profile, character, balance, inventory] = await Promise.all([
      api.getProfile(),
      api.getCharacter(),
      api.getPointBalance(),
      api.getInventory(),
    ])
    expect(profile.userId).toBe('u-1')
    expect(profile.username).toBe('ぼうけんしゃ')
    expect(character.name).toBe('ミカ')
    expect(character.appearance.hairColor).toBe('brown')
    // 存在しない・持っていないアイテムの装備は外す
    expect(character.equipped.top).toBeUndefined()
    expect(character.equipped.head).toBeUndefined()
    expect(balance.balance).toBe(0)
    const ids = inventory.map((i) => i.itemId)
    expect(ids).toContain('top_mikan_tee')
    expect(ids).toContain('top_adventure_tee')
    expect(ids).not.toContain('unknown_item')
    // 壊れたデータでも、その後の操作は続けられる
    expect((await earn(api, 10_000)).awardedPoints).toBe(100)
  })

  it('バージョン1の所持数データを引き継ぐ', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        profile: { userId: 'u-2', createdAt: '2026-11-01T00:00:00.000Z' },
        character: { name: 'ミカ', equipped: { top: 'top_mikan_tee' } },
        stepRecords: {},
        stepAwards: {},
        transactions: [],
        balance: 120,
        inventory: { top_mikan_tee: 3 },
      }),
    )
    const api = createApi()
    expect((await api.getPointBalance()).balance).toBe(120)
    expect((await api.getCharacter()).equipped.top).toBe('top_mikan_tee')
    expect((await api.getInventory()).filter((i) => i.itemId === 'top_mikan_tee')).toHaveLength(1)
  })

  it('保存に失敗したときは利用者向けのエラーを返し、変更は反映しない', async () => {
    const api = createApi()
    await fund(api, 50)
    const failing = new MemoryStorage()
    failing.data.set(STORAGE_KEY, storage.getItem(STORAGE_KEY)!)
    failing.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    const broken = new MockGameApi({ storage: failing, provider, latencyMs: 0, random: sequence(0, 0), now: () => NOW })
    await expect(broken.drawGacha()).rejects.toMatchObject({ code: 'storage_failed' })
    expect((await broken.getPointBalance()).balance).toBe(50)
  })
})
