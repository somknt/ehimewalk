// メインクエスト（2026-12-11 決定）。サーバーは supabase/migrations/026_quests_v2.sql（public.main_quests と同じにする）
// - 第1章〜第6章。章が進むほどむずかしい。どのクエストも 1 回だけ、報酬はコイン
// - 各章の最後のクエストは、その章のゴールの大スポット（みかん3個）を訪れること。
//   章のクエストを全部クリア（報酬を受け取る）すると、次の章が開く
// - 進み具合は、これまでの記録の合計で数える（歩数・訪れたスポット・チェックイン・ガチャ・限定アイテムの交換）

/**
 * total_steps：これまでの歩数の合計 / day_steps：1 日の歩数の最高 / goal_days：threshold 歩以上の日の数 /
 * visit_large：訪れた大スポットの数 / visit_medium：訪れた中スポットの数 / municipalities：スポットを訪れた市町の数 /
 * small_checkins：近くのお店（小スポット）でチェックインした回数 / gacha_draws：ガチャの回数 /
 * item_exchanges：限定アイテムを交換した数 / visit_spot：spotId のスポットを訪れた
 */
export type MainQuestKind =
  | 'total_steps'
  | 'day_steps'
  | 'goal_days'
  | 'visit_large'
  | 'visit_medium'
  | 'municipalities'
  | 'small_checkins'
  | 'gacha_draws'
  | 'item_exchanges'
  | 'visit_spot'

export interface MainQuest {
  questId: string
  chapter: number
  kind: MainQuestKind
  target: number
  /** goal_days：何歩以上の日を数えるか */
  threshold?: number
  /** visit_spot：訪れるスポット */
  spotId?: string
  rewardCoins: number
}

export interface MainChapter {
  chapter: number
  title: string
  /** 章のゴール（次の章へ進むために訪れる大スポット） */
  gateSpotId: string
}

export const MAIN_CHAPTERS: readonly MainChapter[] = [
  { chapter: 1, title: 'はじまりの城下町', gateSpotId: 'matsuyama_castle' },
  { chapter: 2, title: '夕日の伊予路', gateSpotId: 'shimonada_station' },
  { chapter: 3, title: '城と町並みの大洲', gateSpotId: 'ozu_castle' },
  { chapter: 4, title: 'しまなみの海', gateSpotId: 'imabari_castle' },
  { chapter: 5, title: '南予の海と城', gateSpotId: 'uwajima_castle' },
  { chapter: 6, title: '天空の石鎚', gateSpotId: 'ehime_38206_01' },
]

type Row = [kind: MainQuestKind, target: number, rewardCoins: number, threshold?: number]

/** 章ごとのクエスト（最後に、章のゴールの大スポットを足す） */
const CHAPTER_ROWS: Record<number, { rows: Row[]; gateReward: number }> = {
  1: {
    rows: [
      ['total_steps', 1000, 20],
      ['day_steps', 3000, 30],
      ['small_checkins', 1, 20],
      ['visit_medium', 1, 30],
      ['gacha_draws', 1, 20],
      ['total_steps', 10000, 50],
      ['goal_days', 3, 50, 3000],
    ],
    gateReward: 100,
  },
  2: {
    rows: [
      ['total_steps', 30000, 50],
      ['day_steps', 6000, 50],
      ['small_checkins', 5, 40],
      ['visit_medium', 3, 60],
      ['visit_large', 2, 80],
      ['goal_days', 3, 60, 6000],
      ['item_exchanges', 1, 50],
    ],
    gateReward: 150,
  },
  3: {
    rows: [
      ['total_steps', 80000, 80],
      ['day_steps', 8000, 70],
      ['municipalities', 3, 80],
      ['visit_medium', 6, 90],
      ['visit_large', 4, 100],
      ['goal_days', 5, 90, 8000],
      ['gacha_draws', 10, 60],
    ],
    gateReward: 200,
  },
  4: {
    rows: [
      ['total_steps', 150000, 100],
      ['day_steps', 10000, 100],
      ['small_checkins', 20, 80],
      ['municipalities', 5, 110],
      ['visit_large', 6, 130],
      ['goal_days', 5, 120, 10000],
      ['item_exchanges', 3, 100],
    ],
    gateReward: 250,
  },
  5: {
    rows: [
      ['total_steps', 300000, 150],
      ['day_steps', 15000, 130],
      ['visit_medium', 12, 150],
      ['municipalities', 8, 150],
      ['visit_large', 10, 180],
      ['goal_days', 10, 160, 10000],
      ['gacha_draws', 30, 100],
    ],
    gateReward: 300,
  },
  6: {
    rows: [
      ['total_steps', 500000, 200],
      ['day_steps', 20000, 180],
      ['small_checkins', 50, 150],
      ['municipalities', 12, 200],
      ['visit_large', 15, 250],
      ['goal_days', 20, 220, 10000],
      ['visit_medium', 20, 220],
    ],
    gateReward: 500,
  },
}

/** 並び順（章 → 章の中の順。サーバーの sort_order と同じ） */
export const MAIN_QUESTS: readonly MainQuest[] = MAIN_CHAPTERS.flatMap(({ chapter, gateSpotId }) => {
  const { rows, gateReward } = CHAPTER_ROWS[chapter]
  const quests: MainQuest[] = rows.map(([kind, target, rewardCoins, threshold], i) => ({
    questId: `main_${chapter}_${i + 1}`,
    chapter,
    kind,
    target,
    ...(threshold ? { threshold } : {}),
    rewardCoins,
  }))
  quests.push({ questId: `main_${chapter}_gate`, chapter, kind: 'visit_spot', target: 1, spotId: gateSpotId, rewardCoins: gateReward })
  return quests
})

export const getMainQuest = (questId: string): MainQuest | undefined => MAIN_QUESTS.find((q) => q.questId === questId)
export const getMainChapter = (chapter: number): MainChapter | undefined => MAIN_CHAPTERS.find((c) => c.chapter === chapter)

const n = (value: number) => value.toLocaleString('ja-JP')

/** クエストの名前（spotName：visit_spot のスポットの名前） */
export function mainQuestTitle(quest: MainQuest, spotName?: string): string {
  switch (quest.kind) {
    case 'total_steps':
      return `これまでに合計 ${n(quest.target)} 歩あるく`
    case 'day_steps':
      return `1日で ${n(quest.target)} 歩あるく`
    case 'goal_days':
      return `${n(quest.threshold ?? 0)} 歩以上あるいた日を ${quest.target} 日つくる`
    case 'visit_large':
      return `大スポット（みかん3個）を ${quest.target} か所おとずれる`
    case 'visit_medium':
      return `中スポット（みかん2個）を ${quest.target} か所おとずれる`
    case 'municipalities':
      return `${quest.target} つの市町のスポットをおとずれる`
    case 'small_checkins':
      return `近くのお店（小スポット）で ${quest.target} 回チェックイン`
    case 'gacha_draws':
      return `ガチャを合計 ${quest.target} 回ひく`
    case 'item_exchanges':
      return `限定アイテムを ${quest.target} 個こうかんする`
    case 'visit_spot':
      return `章のゴール：${spotName ?? 'ゴールの大スポット'}をおとずれる`
  }
}

export function mainQuestUnit(kind: MainQuestKind): string {
  switch (kind) {
    case 'total_steps':
    case 'day_steps':
      return '歩'
    case 'goal_days':
      return '日'
    case 'visit_large':
    case 'visit_medium':
    case 'visit_spot':
      return 'か所'
    case 'municipalities':
      return '市町'
    case 'small_checkins':
    case 'gacha_draws':
      return '回'
    case 'item_exchanges':
      return '個'
  }
}
