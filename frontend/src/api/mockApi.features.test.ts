// shiomi ブランチから取り込んだ機能（キャラクター作成・ログインボーナス（いまはデイリークエスト）・ランキング・チェックイン・
// AI クエスト・健康ミッション・データ削除）と、保存データの移行のテスト。
// 書き方は mockApi.test.ts に合わせる（メモリの保存先・固定の日時・待ち時間なし）。
import { beforeEach, describe, expect, it } from 'vitest'
import { toJstDateKey } from '../domain/date'
import type { DailySteps, DateKey } from '../domain/types'
import { DAILY_MISSION_MIKAN_POINTS } from '../domain/dailyMissions'
import { AI_QUEST_DAILY_LIMIT, MemoryStorage, MockGameApi, STORAGE_KEY } from './mockApi'
import type { StepDataProvider } from './stepProviders/types'
import type { OnboardingInput } from './types'

/** 2026-11-11 12:00 JST */
const NOW = new Date('2026-11-11T03:00:00Z')
const TODAY = toJstDateKey(NOW)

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

let storage: MemoryStorage
let provider: FixedStepProvider

const createApi = () => new MockGameApi({ storage, provider, latencyMs: 0, now: () => NOW, enableDemoTools: true })

const onboarding: OnboardingInput = {
  username: 'てすと',
  characterName: 'ミカン',
  appearance: { gender: 'girl', hairStyle: 'bob', hairColor: 'mikan', skinTone: 'light', eyeColor: 'brown' },
  topItemId: 'top_leaf_tee',
  bottomItemId: 'bottom_navy_skirt',
}

const stored = () => JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')

beforeEach(() => {
  storage = new MemoryStorage()
  provider = new FixedStepProvider()
})

describe('キャラクター作成', () => {
  it('はじめは作成前で、作成すると外見・初期衣装・名前が保存される', async () => {
    const api = createApi()
    expect((await api.getSession()).profile.onboarded).toBe(false)
    const session = await api.completeOnboarding(onboarding)
    expect(session.profile).toMatchObject({ onboarded: true, username: 'てすと' })
    expect(session.character).toMatchObject({ name: 'ミカン', appearance: onboarding.appearance })
    expect(session.character.equipped).toMatchObject({ top: 'top_leaf_tee', bottom: 'bottom_navy_skirt' })
    // 選んだ初期衣装は持ち物に入る
    const inventory = (await createApi().getInventory()).map((item) => item.itemId)
    expect(inventory).toEqual(expect.arrayContaining(['top_leaf_tee', 'bottom_navy_skirt']))
  })

  it('名前が空・長すぎる場合や、選べない服は保存しない', async () => {
    const api = createApi()
    await expect(api.completeOnboarding({ ...onboarding, characterName: '  ' })).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(api.completeOnboarding({ ...onboarding, username: 'あ'.repeat(13) })).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(api.completeOnboarding({ ...onboarding, topItemId: 'head_castle_kabuto' })).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(
      api.completeOnboarding({ ...onboarding, appearance: { ...onboarding.appearance, hairColor: 'gold' as 'mikan' } }),
    ).rejects.toMatchObject({ code: 'invalid_input' })
    expect((await api.getSession()).profile.onboarded).toBe(false)
  })
})

describe('プロフィール', () => {
  it('目標は1,000〜20,000歩の範囲だけ', async () => {
    const api = createApi()
    await expect(api.updateProfile({ dailyGoal: 50_000 })).rejects.toMatchObject({ code: 'invalid_input' })
    expect((await api.updateProfile({ dailyGoal: 8000 })).profile.dailyGoal).toBe(8000)
  })

  it('獲得していない称号は選べず、獲得した称号は名前も変わる', async () => {
    const api = createApi()
    await expect(api.updateProfile({ titleId: 'gacha_debut' })).rejects.toMatchObject({ code: 'invalid_input' })
    // ガチャを 1 回引くと「ガチャデビュー」を獲得する
    await api.demo!.addCoins(100)
    await api.drawGacha()
    const session = await api.updateProfile({ titleId: 'gacha_debut' })
    expect(session.profile).toMatchObject({ titleId: 'gacha_debut', title: 'ガチャデビュー' })
  })
})

// いままでのログインボーナスは、デイリークエストの「アプリをひらく」（みかんポイント 10）になった
describe('デイリークエストの「アプリをひらく」', () => {
  it('1日1回だけ受け取れ、残高の変化が通知される', async () => {
    const api = createApi()
    const seen: number[] = []
    api.onBalanceChange((balance) => seen.push(balance.mikanPoints))
    const first = await api.claimDailyMission('login')
    expect(first).toMatchObject({ mikanReward: DAILY_MISSION_MIKAN_POINTS, coinReward: 0 })
    expect(first.balance.loginBonusClaimedToday).toBe(true)
    await expect(api.claimDailyMission('login')).rejects.toMatchObject({ code: 'invalid_input' })
    expect(await api.getPointBalance()).toMatchObject({ balance: 0, mikanPoints: DAILY_MISSION_MIKAN_POINTS })
    expect(seen).toEqual([DAILY_MISSION_MIKAN_POINTS])
  })

  it('連打しても2回付与されない', async () => {
    const api = createApi()
    await Promise.allSettled([api.claimDailyMission('login'), api.claimDailyMission('login'), api.claimDailyMission('login')])
    expect((await api.getPointBalance()).mikanPoints).toBe(DAILY_MISSION_MIKAN_POINTS)
  })
})

describe('ランキング', () => {
  it('デモ歩数は正式ランキングに入らず、参考順位だけ出る', async () => {
    const api = createApi()
    provider.steps[TODAY] = 6000
    await api.syncSteps()
    const ranking = await api.getRanking('all')
    expect(ranking.me).toMatchObject({ eligible: false, excludedReason: 'demo_data', weeklySteps: 6000 })
    expect(ranking.entries.some((entry) => entry.isMe)).toBe(false)
    expect(ranking.entries.every((entry) => entry.isSample)).toBe(true)
  })

  it('愛媛県ランキングに参加しない設定なら、その理由を返す', async () => {
    const api = createApi()
    await api.updateProfile({ ehimeRankingOptIn: false })
    expect((await api.getRanking('ehime')).me.excludedReason).toBe('not_opted_in')
  })

  it('応援はフレンドにだけ、決まった種類だけ送れる', async () => {
    const api = createApi()
    // 届いている申請を承認してフレンドにする
    const [request] = (await api.getFriends()).incoming
    await api.respondFriendRequest(request.userId, true)
    const friend = (await api.getRanking('friends')).entries[0]
    expect(friend.userId).toBe(request.userId)
    await expect(api.sendCheer(friend.userId, 'nice')).resolves.toBeUndefined()
    await expect(api.sendCheer('sample-0', 'nice')).rejects.toMatchObject({ code: 'not_found' })
    await expect(api.sendCheer(friend.userId, 'bad' as 'nice')).rejects.toMatchObject({ code: 'invalid_input' })
  })
})

describe('チェックイン', () => {
  const dogo = { spotId: 'dogo_onsen_honkan', latitude: 33.852, longitude: 132.7864, accuracyM: 10, via: 'list' as const }

  it('遠い場所からはチェックインできない', async () => {
    const result = await createApi().checkIn({ ...dogo, latitude: 35.68, longitude: 139.76 })
    expect(result.status).toBe('too_far')
  })

  it('誤差が大きい位置では判定しない', async () => {
    expect((await createApi().checkIn({ ...dogo, accuracyM: 500 })).status).toBe('low_accuracy')
  })

  it('チェックインでは限定アイテムは付かず、座標は保存しない', async () => {
    const api = createApi()
    const first = await api.checkIn(dogo)
    const second = await api.checkIn(dogo)
    expect(first).toMatchObject({ status: 'success', firstVisit: true, rewardItemId: null })
    expect(second).toMatchObject({ status: 'success', firstVisit: false, rewardItemId: null })
    expect((await api.getInventory()).map((i) => i.itemId)).not.toContain('top_onsen_yukata')
    expect(JSON.stringify(stored().visits)).not.toContain('132.7864')
  })

  it('訪れたスポットの限定アイテムを、みかんポイントで交換できる（SR は 60）', async () => {
    const api = createApi()
    // 訪れる前は交換できない
    await expect(api.exchangeSpotItem('dogo_onsen_honkan')).rejects.toMatchObject({ code: 'invalid_input' })
    await api.checkIn(dogo)
    // ポイントが足りない（5,000 歩 = 50 ポイント）
    await api.demo!.addSteps(5000)
    await expect(api.exchangeSpotItem('dogo_onsen_honkan')).rejects.toMatchObject({ code: 'insufficient_points' })
    expect((await api.getInventory()).map((i) => i.itemId)).not.toContain('top_onsen_yukata')
    await api.demo!.addSteps(1000) // 6,000 歩 = 60 ポイント
    const seen: number[] = []
    api.onBalanceChange((b) => seen.push(b.mikanPoints))
    const result = await api.exchangeSpotItem('dogo_onsen_honkan')
    expect(result).toMatchObject({ itemId: 'top_onsen_yukata', exchanged: true, cost: 60, balance: { mikanPoints: 0 } })
    expect(seen).toEqual([0])
    expect((await createApi().getInventory()).map((i) => i.itemId)).toContain('top_onsen_yukata')
    // 持っているものは交換し直さない
    expect(await api.exchangeSpotItem('dogo_onsen_honkan')).toMatchObject({ exchanged: false, alreadyOwned: true, cost: 0 })
    // 小スポット・存在しないスポットには交換できるアイテムがない
    await expect(api.exchangeSpotItem('nothing')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('連打しても、みかんポイントで 2 回交換されない', async () => {
    const api = createApi()
    await api.checkIn(dogo)
    // 10,000 歩 = 100 ポイント
    await api.demo!.addSteps(10000)
    const results = await Promise.all([api.exchangeSpotItem('dogo_onsen_honkan'), api.exchangeSpotItem('dogo_onsen_honkan')])
    expect(results.filter((r) => r.exchanged)).toHaveLength(1)
    expect((await api.getPointBalance()).mikanPoints).toBe(40)
  })

  it('AI経由の訪問は、サーバーが提案したクエストのスポットだけ認める', async () => {
    const api = createApi()
    const generated = await api.generateQuest({ startSpotId: 'matsuyama_castle', minutes: 45, interests: ['歴史'], load: 'normal' })
    if (generated.status !== 'ok') throw new Error('クエストが作られなかった')
    const spotId = generated.quest.spots[0].spotId
    const viaQuest = await api.checkIn({
      spotId,
      latitude: 0,
      longitude: 0,
      accuracyM: 0,
      via: 'ai_quest',
      questId: generated.quest.questId,
      demoLocation: true,
    })
    expect(viaQuest).toMatchObject({ status: 'success', visit: { via: 'ai_quest', verified: false } })

    const fake = await api.checkIn({ spotId: 'imabari_castle', latitude: 0, longitude: 0, accuracyM: 0, via: 'ai_quest', questId: 'fake', demoLocation: true })
    expect(fake).toMatchObject({ status: 'success', visit: { via: 'list' } })
  })
})

describe('AI散策クエスト（モック）', () => {
  it('登録スポットだけを提案し、モックであることが分かる', async () => {
    const result = await createApi().generateQuest({ startSpotId: 'matsuyama_castle', minutes: 60, interests: ['温泉'], load: 'easy' })
    if (result.status !== 'ok') throw new Error('クエストが作られなかった')
    expect(result.quest.generatedBy).toBe('mock')
    expect(result.quest.spots.map((s) => s.spotId)).toContain('dogo_onsen_honkan')
    expect(result.quest.estimate?.basis).toBe('straight_line')
  })

  it('近くに登録スポットが無い現在地では、いちばん近いスポットを案内する', async () => {
    const result = await createApi().generateQuest({
      startSpotId: 'current',
      currentLocation: { latitude: 35.681, longitude: 139.767 },
      minutes: 30,
      interests: [],
      load: 'normal',
    })
    expect(result.status).toBe('no_spots')
  })

  it('不正な条件は受け付けない', async () => {
    const api = createApi()
    await expect(api.generateQuest({ startSpotId: 'matsuyama_castle', minutes: 500, interests: [], load: 'normal' })).rejects.toMatchObject({
      code: 'invalid_input',
    })
    await expect(api.generateQuest({ startSpotId: 'nowhere', minutes: 30, interests: [], load: 'normal' })).rejects.toMatchObject({
      code: 'not_found',
    })
  })

  it('1日の回数に上限がある', async () => {
    const api = createApi()
    const request = { startSpotId: 'matsuyama_castle', minutes: 30, interests: [], load: 'normal' as const }
    for (let i = 0; i < AI_QUEST_DAILY_LIMIT; i++) await api.generateQuest(request)
    expect((await api.generateQuest(request)).status).toBe('quota_exceeded')
    expect((await api.getActivitySummary()).questGenerations).toBe(AI_QUEST_DAILY_LIMIT)
  })
})

describe('健康ミッション', () => {
  it('過去7日の平均から、無理のない目標を提案する', async () => {
    const api = createApi()
    provider.steps[TODAY] = 21_000 // 7 日平均 3,000 歩
    await api.syncSteps()
    expect(await api.getWeeklyMission()).toMatchObject({ kind: 'increase', targetSteps: 3300, average7Days: 3000, generatedBy: 'mock' })
  })
})

describe('データ削除', () => {
  it('すべて消え、次に読み込むとキャラクター作成からやり直しになる', async () => {
    const api = createApi()
    await api.completeOnboarding(onboarding)
    await api.claimDailyMission('login')
    await api.deleteAllData()
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    const session = await createApi().getSession()
    expect(session.profile.onboarded).toBe(false)
    expect((await createApi().getPointBalance()).balance).toBe(0)
  })
})

describe('保存データの移行', () => {
  it('sugiyama1 の形（バージョン2）は作成済みとして引き継ぎ、称号の名前を ID に直す', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        profile: { userId: 'u-1', username: 'すぎやま', title: 'ガチャデビュー', createdAt: '2026-11-01T00:00:00.000Z' },
        character: { name: 'テン', equipped: {} },
        inventory: { top_adventure_tee: { acquiredAt: '2026-11-01T00:00:00.000Z' } },
        balance: 120,
        demoHistory: [],
      }),
    )
    const session = await createApi().getSession()
    expect(session.profile).toMatchObject({ userId: 'u-1', username: 'すぎやま', onboarded: true, titleId: 'gacha_debut' })
    expect((await createApi().getPointBalance()).balance).toBe(120)
    // 移行した形は、次に保存したときにバージョン 3 で書き込まれ、作成済みのまま残る
    await createApi().claimDailyMission('login')
    expect(stored().version).toBe(3)
    expect(stored().profile).toMatchObject({ onboarded: true, titleId: 'gacha_debut' })
    expect((await createApi().getSession()).profile.onboarded).toBe(true)
  })

  it('shiomi の試作版の形（所持数・訪問記録）も引き継ぐ', async () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        profile: { userId: 'u-2', username: 'しおみ', titleId: 'first_journey', onboarded: false, createdAt: '2026-11-01T00:00:00.000Z' },
        inventory: { head_mikan_hat: { itemId: 'head_mikan_hat', quantity: 2, firstAcquiredAt: '2026-11-05T00:00:00.000Z' } },
        visits: { dogo_onsen_honkan: { spotId: 'dogo_onsen_honkan', visitedAt: '2026-11-06T00:00:00.000Z', via: 'ai_quest', verified: true } },
        balance: 30,
      }),
    )
    const api = createApi()
    const session = await api.getSession()
    // 作成前のまま保存されていた場合は、作成画面から始める
    expect(session.profile).toMatchObject({ onboarded: false, titleId: 'first_journey' })
    expect((await api.getInventory()).find((i) => i.itemId === 'head_mikan_hat')?.acquiredAt).toBe('2026-11-05T00:00:00.000Z')
    expect(await api.getVisits()).toEqual([
      { spotId: 'dogo_onsen_honkan', visitedAt: '2026-11-06T00:00:00.000Z', via: 'ai_quest', verified: true },
    ])
  })
})

describe('発表用のデモ用データ', () => {
  it('途中まで遊んだ状態になり、正式ランキングには入らない', async () => {
    const api = createApi()
    await api.completeOnboarding(onboarding)
    await api.claimDailyMission('login')
    const before = (await api.getSession()).profile
    await api.demo!.prepareShowcase()

    const session = await api.getSession()
    // フレンドIDとユーザー ID は変わらない
    expect(session.profile).toMatchObject({ friendCode: before.friendCode, userId: before.userId })
    expect(session.profile).toMatchObject({ onboarded: true, username: 'デモユーザー' })
    expect(session.character.equipped).toMatchObject({ head: 'head_mikan_hat', pet: 'pet_koromikan' })
    const records = await api.getStepRecords('2026-11-05', TODAY)
    expect(records).toHaveLength(7)
    expect(records.every((r) => r.verification === 'excluded')).toBe(true)
    // 歩数 44,500 歩 → 445 みかんポイント（100 歩 = 1）。コインは 300。前のログインボーナスは消えている
    const balance = await api.getPointBalance()
    expect(balance).toMatchObject({ balance: 300, mikanPoints: 445 })
    expect(balance.loginBonusClaimedToday).toBe(false)
    expect((await api.getVisits()).map((v) => v.spotId)).toEqual(['dogo_onsen_honkan'])
    expect((await api.getRanking('all')).me.excludedReason).toBe('demo_data')
    // もう一度同期しても、二重付与されない
    await api.syncSteps()
    expect((await api.getPointBalance()).mikanPoints).toBe(445)
  })
})

describe('フレンド', () => {
  /** 時刻を進められる API（申請の承認待ちを試すため） */
  function createApiWithClock() {
    let now = NOW.getTime()
    const api = new MockGameApi({ storage, provider, latencyMs: 0, now: () => new Date(now), enableDemoTools: true })
    return { api, advance: (ms: number) => (now += ms) }
  }

  it('はじめは届いた申請が2件あり、フレンドはいない', async () => {
    const data = await createApi().getFriends()
    expect(data.friends).toEqual([])
    expect(data.incoming.map((e) => e.userId)).toEqual(expect.arrayContaining(['sample-1', 'sample-5']))
    expect(data.myFriendCode).toMatch(/^[A-Z2-9]{8}$/)
    // 申請中の相手の歩数は見せない
    expect(data.incoming.every((e) => e.weeklySteps === null)).toBe(true)
  })

  it('フレンドコードで探して申請でき、承認されるとフレンドになる', async () => {
    const { api, advance } = createApiWithClock()
    const [sample] = (await api.getFriends()).sampleCodes
    // 小文字・ハイフン付きでも探せる
    const formatted = `${sample.friendCode.slice(0, 4)}-${sample.friendCode.slice(4)}`.toLowerCase()
    const found = await api.findUserByFriendCode(formatted)
    expect(found).toMatchObject({ username: sample.username, relation: 'none' })
    const sent = await api.sendFriendRequest(sample.friendCode)
    expect(sent.outgoing.map((e) => e.username)).toEqual([sample.username])
    // サンプルユーザーは数秒後に承認する（モック）
    advance(6000)
    const after = await api.getFriends()
    expect(after.outgoing).toEqual([])
    expect(after.friends[0]).toMatchObject({ username: sample.username, relation: 'friend' })
    expect(after.friends[0].weeklySteps).toBeGreaterThan(0)
    expect((await api.getRanking('friends')).entries.map((e) => e.username)).toEqual([sample.username])
  })

  it('届いた申請の承認・見送り、フレンドの解除ができる', async () => {
    const api = createApi()
    let data = await api.respondFriendRequest('sample-1', true)
    expect(data.friends.map((e) => e.userId)).toEqual(['sample-1'])
    data = await api.respondFriendRequest('sample-5', false)
    expect(data.incoming).toEqual([])
    data = await api.removeFriend('sample-1')
    expect(data.friends).toEqual([])
    await expect(api.sendCheer('sample-1', 'nice')).rejects.toMatchObject({ code: 'not_found' })
    // 解除・見送りした状態は、再読み込みしても変わらない
    expect((await createApi().getFriends()).incoming).toEqual([])
  })

  it('相手から申請が届いている人に申請すると、そのままフレンドになる', async () => {
    const api = createApi()
    const code = (await api.findUserByFriendCode((await api.getFriends()).sampleCodes[0].friendCode))!
    expect(code.relation).toBe('none')
    const incomingUser = (await api.getFriends()).incoming[0]
    const sample = (await import('./sampleUsers')).SAMPLE_USERS.find((u) => u.userId === incomingUser.userId)!
    const data = await api.sendFriendRequest(sample.friendCode)
    expect(data.friends.map((e) => e.userId)).toEqual([incomingUser.userId])
  })

  it('正しくないコード・自分のコード・存在しないコードは申請できない', async () => {
    const api = createApi()
    await expect(api.findUserByFriendCode('ABC')).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(api.findUserByFriendCode('ABCD-EFG0')).rejects.toMatchObject({ code: 'invalid_input' })
    const { myFriendCode } = await api.getFriends()
    expect((await api.findUserByFriendCode(myFriendCode))?.relation).toBe('self')
    await expect(api.sendFriendRequest(myFriendCode)).rejects.toMatchObject({ code: 'invalid_input' })
    expect(await api.findUserByFriendCode('ZZZZZZZZ')).toBeNull()
    await expect(api.sendFriendRequest('ZZZZZZZZ')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('フレンド関係が無い古いデータは、初めて使うときと同じ状態になる', async () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, profile: { userId: 'u-9', onboarded: true } }))
    expect((await createApi().getFriends()).incoming).toHaveLength(2)
  })

  it('発表用のデモ用データでは、フレンド3人と申請1件がある', async () => {
    const api = createApi()
    await api.demo!.prepareShowcase()
    const data = await api.getFriends()
    expect(data.friends).toHaveLength(3)
    expect(data.incoming).toHaveLength(1)
  })
})

describe('みんな共通のクエスト', () => {
  const findQuest = async (api: MockGameApi, questId: string) => (await api.getCommonQuests()).find((s) => s.quest.questId === questId)!

  it('達成前は受け取れず、達成すると1回だけコインを受け取れる', async () => {
    const api = createApi()
    await expect(api.claimCommonQuest('daily_3000')).rejects.toMatchObject({ code: 'invalid_input' })
    provider.steps[TODAY] = 3500
    await api.syncSteps()
    expect(await findQuest(api, 'daily_3000')).toMatchObject({ progress: 3500, completed: true, claimed: false })
    const before = (await api.getPointBalance()).balance
    const result = await api.claimCommonQuest('daily_3000')
    expect(result.reward).toBe(20)
    expect(result.balance.balance).toBe(before + 20)
    expect(result.quests.find((s) => s.quest.questId === 'daily_3000')?.claimed).toBe(true)
    await expect(api.claimCommonQuest('daily_3000')).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(api.claimCommonQuest('nothing')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('連打しても2回受け取れない', async () => {
    const api = createApi()
    provider.steps[TODAY] = 3500
    await api.syncSteps()
    const before = (await api.getPointBalance()).balance
    await Promise.allSettled([api.claimCommonQuest('daily_3000'), api.claimCommonQuest('daily_3000')])
    expect((await api.getPointBalance()).balance).toBe(before + 20)
  })

  it('毎週のクエストは月曜からの合計で判定し、次の週にはまた受け取れる', async () => {
    let now = NOW.getTime()
    const api = new MockGameApi({ storage, provider, latencyMs: 0, now: () => new Date(now), enableDemoTools: true })
    // 2026-11-11 は水曜。前の週の日曜（11/8）の歩数は数えない
    provider.steps['2026-11-08'] = 50_000
    provider.steps['2026-11-09'] = 20_000
    provider.steps['2026-11-10'] = 9_000
    await api.syncSteps()
    expect(await findQuest(api, 'weekly_30000')).toMatchObject({ progress: 29_000, completed: false, resetsOn: '2026-11-16' })
    provider.steps[TODAY] = 1_000
    await api.syncSteps()
    await api.claimCommonQuest('weekly_30000')
    expect((await findQuest(api, 'weekly_30000')).claimed).toBe(true)
    // 次の週の月曜
    now += 5 * 24 * 60 * 60 * 1000
    provider.steps['2026-11-16'] = 30_000
    await api.syncSteps()
    expect(await findQuest(api, 'weekly_30000')).toMatchObject({ progress: 30_000, completed: true, claimed: false })
  })

  it('スポットめぐりは訪問したスポットの数で進み、全部まわると受け取れる', async () => {
    const api = createApi()
    const visit = (spotId: string) => api.checkIn({ spotId, latitude: 0, longitude: 0, accuracyM: 0, via: 'list', demoLocation: true })
    await visit('dogo_onsen_honkan')
    expect(await findQuest(api, 'matsuyama_history')).toMatchObject({ progress: 1, completed: false, visitedSpotIds: ['dogo_onsen_honkan'] })
    await visit('matsuyama_castle')
    expect((await findQuest(api, 'matsuyama_history')).completed).toBe(true)
    expect((await api.claimCommonQuest('matsuyama_history')).reward).toBe(150)
    // 1回だけのクエストは、日がたっても受け取り済みのまま
    expect((await findQuest(api, 'matsuyama_history')).claimed).toBe(true)
  })

  it('みんなの歩数のクエストは、自分が少しも歩いていないと受け取れない', async () => {
    const api = createApi()
    const status = await findQuest(api, 'community_weekly')
    expect(status.participants).toBeGreaterThan(1)
    expect(status.myContribution).toBe(0)
    expect(status.completed).toBe(false)
  })
})

describe('スポットの報酬（初回・再獲得。サーバーの 011 と同じ規則）', () => {
  const HOUR = 60 * 60 * 1000
  const DAY = 24 * HOUR
  /** 時刻を進められる API */
  const timedApi = () => {
    const clock = { now: NOW.getTime() }
    const api = new MockGameApi({ storage, provider, latencyMs: 0, now: () => new Date(clock.now), enableDemoTools: true })
    return { api, clock }
  }
  const visit = (api: MockGameApi, spotId: string) =>
    api.checkIn({ spotId, latitude: 0, longitude: 0, accuracyM: 0, via: 'list', demoLocation: true })
  const shop = (n: number) => ({ osmId: `node/${900000 + n}`, name: `テストのお店${n}`, category: 'コンビニ', latitude: 33.84, longitude: 132.77 })
  const visitShop = (api: MockGameApi, n: number) =>
    api.checkInSmallSpot({ spot: shop(n), latitude: 33.84, longitude: 132.77, accuracyM: 10, demoLocation: true })

  it('大スポット：はじめて 200 コイン、同じ月はなし、月が替わると 150 コイン', async () => {
    const { api, clock } = timedApi()
    const first = await visit(api, 'matsuyama_castle')
    expect(first).toMatchObject({ status: 'success', rewardCoins: 200, firstReward: true, rewardItemId: null })
    clock.now += 5 * DAY // 11 月 16 日
    const again = await visit(api, 'matsuyama_castle')
    expect(again).toMatchObject({ rewardCoins: 0, alreadyClaimed: true, rewardItemId: null })
    // 次に受け取れるのは 12 月 1 日 0 時（日本時間）
    if (again.status === 'success') expect(again.nextRewardAt).toBe('2026-11-30T15:00:00.000Z')
    clock.now = new Date('2026-11-30T15:00:00Z').getTime()
    expect(await visit(api, 'matsuyama_castle')).toMatchObject({ rewardCoins: 150, firstReward: false })
    expect((await api.getPointBalance()).balance).toBe(350)
  })

  it('中スポット：はじめて 100 コイン、3 日あけて週 1 回 75 コイン', async () => {
    const { api, clock } = timedApi()
    // 2026-11-11 は水曜日
    expect(await visit(api, 'bansuisou')).toMatchObject({ rewardCoins: 100, rewardItemId: null })
    clock.now += 2 * DAY // 金曜：3 日たっていない
    expect(await visit(api, 'bansuisou')).toMatchObject({ rewardCoins: 0, alreadyClaimed: true })
    clock.now += 2 * DAY // 日曜：3 日たったが、同じ週
    expect(await visit(api, 'bansuisou')).toMatchObject({ rewardCoins: 0 })
    clock.now += 1 * DAY // 月曜：新しい週
    expect(await visit(api, 'bansuisou')).toMatchObject({ rewardCoins: 75 })
    clock.now += 1 * DAY // 火曜：同じ週で 1 日しかたっていない
    expect(await visit(api, 'bansuisou')).toMatchObject({ rewardCoins: 0 })
    expect((await api.getPointBalance()).balance).toBe(175)
  })

  it('小スポット：はじめて 25 コイン、10 時間あけると 20 コイン、限定アイテムはない、1 日 10 か所まで', async () => {
    const { api, clock } = timedApi()
    expect(await visitShop(api, 1)).toMatchObject({ status: 'success', rewardCoins: 25 })
    clock.now += 9 * HOUR
    expect(await visitShop(api, 1)).toMatchObject({ rewardCoins: 0, alreadyToday: true })
    clock.now += 1 * HOUR // 前に受け取ってから 10 時間（同じ日の 22 時）
    expect(await visitShop(api, 1)).toMatchObject({ rewardCoins: 20, alreadyToday: false })
    // 1 日の上限は、受け取った回数で数える（同じお店の再獲得も 1 回）
    for (let n = 2; n <= 9; n++) expect(await visitShop(api, n)).toMatchObject({ rewardCoins: 25 })
    expect(await visitShop(api, 10)).toMatchObject({ status: 'limit_reached', todayCount: 10 })
    expect((await api.getInventory()).every((item) => !item.itemId.includes('900'))).toBe(true)
    expect((await api.getSmallSpotActivity()).distinctPlaces).toBe(9)
  })

  it('報酬を受け取れるかの状況は、チェックインの結果と同じ', async () => {
    const { api } = timedApi()
    expect(await api.getSpotStatuses(['ozu_castle'])).toEqual([
      expect.objectContaining({ spotId: 'ozu_castle', firstReward: true, rewardCoins: 200, claimable: true }),
    ])
    await visit(api, 'ozu_castle')
    expect(await api.getSpotStatuses(['ozu_castle'])).toEqual([
      expect.objectContaining({ firstReward: false, rewardCoins: 150, claimable: false, nextRewardAt: '2026-11-30T15:00:00.000Z' }),
    ])
  })
})
