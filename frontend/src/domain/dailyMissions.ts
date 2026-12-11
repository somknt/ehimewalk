// デイリークエスト（2026-12-11 決定）。サーバーは supabase/migrations/026_quests_v2.sql（public.daily_missions と同じにする）
// - 毎日 4 つ：「アプリをひらく」（いままでのログインボーナス）＋ ほかの種類から 3 つ（その日ごとにランダム。日本時間で日が変わると新しくなる）
// - 1 つクリアするごとに、みかんポイント 10。4 つ全部クリアすると、コイン 50
// - 進み具合は、その日（日本時間）の記録で数える

/** login：アプリをひらく / steps：今日の歩数 / checkins：今日のチェックイン（近くのお店を含む）の回数 / gacha：今日のガチャの回数 / global_claim：今日受け取ったグローバルクエストの報酬の数 */
export type DailyMissionKind = 'login' | 'steps' | 'checkins' | 'gacha' | 'global_claim'

export interface DailyMission {
  missionId: string
  kind: DailyMissionKind
  target: number
}

interface DailyMissionDef extends DailyMission {
  /** 同じ日に、同じ種類は 1 つだけ出す */
  category: 'login' | 'steps' | 'spot' | 'gacha' | 'global'
}

/** 1 つクリアするともらえるみかんポイント */
export const DAILY_MISSION_MIKAN_POINTS = 10
/** 4 つ全部クリアするともらえるコイン */
export const DAILY_ALL_CLEAR_COINS = 50
/** 1 日のミッションの数（「アプリをひらく」を含む） */
export const DAILY_MISSION_COUNT = 4

/** 並び順（サーバーの sort_order と同じ） */
export const DAILY_MISSIONS: readonly DailyMissionDef[] = [
  { missionId: 'login', category: 'login', kind: 'login', target: 1 },
  { missionId: 'steps_2000', category: 'steps', kind: 'steps', target: 2000 },
  { missionId: 'steps_3000', category: 'steps', kind: 'steps', target: 3000 },
  { missionId: 'steps_5000', category: 'steps', kind: 'steps', target: 5000 },
  { missionId: 'checkin_1', category: 'spot', kind: 'checkins', target: 1 },
  { missionId: 'checkin_2', category: 'spot', kind: 'checkins', target: 2 },
  { missionId: 'gacha_1', category: 'gacha', kind: 'gacha', target: 1 },
  { missionId: 'global_1', category: 'global', kind: 'global_claim', target: 1 },
]

export const getDailyMission = (missionId: string): DailyMission | undefined => DAILY_MISSIONS.find((m) => m.missionId === missionId)

export function dailyMissionTitle(mission: DailyMission): string {
  switch (mission.kind) {
    case 'login':
      return 'アプリをひらく（ログイン）'
    case 'steps':
      return `今日 ${mission.target.toLocaleString('ja-JP')} 歩あるく`
    case 'checkins':
      return `スポットで ${mission.target} 回チェックイン（近くのお店でもOK）`
    case 'gacha':
      return `ガチャを ${mission.target} 回ひく`
    case 'global_claim':
      return 'グローバルクエストの報酬を 1 つ受け取る'
  }
}

export function dailyMissionUnit(kind: DailyMissionKind): string {
  return kind === 'steps' ? '歩' : kind === 'global_claim' ? 'つ' : '回'
}

/**
 * その日のミッション（「アプリをひらく」＋ ほかの種類から 3 つ）。random は 0 以上 1 未満を返す関数。
 * モックで使う（サーバーは 026 の private.daily_mission_set で同じ決まりで選ぶ）
 */
export function pickDailyMissions(random: () => number): string[] {
  const categories = [...new Set(DAILY_MISSIONS.filter((m) => m.category !== 'login').map((m) => m.category))]
  const chosen: string[] = []
  for (let i = 0; i < DAILY_MISSION_COUNT - 1 && categories.length > 0; i++) {
    const [category] = categories.splice(Math.floor(random() * categories.length), 1)
    const options = DAILY_MISSIONS.filter((m) => m.category === category)
    chosen.push(options[Math.floor(random() * options.length)].missionId)
  }
  const order = (id: string) => DAILY_MISSIONS.findIndex((m) => m.missionId === id)
  return ['login', ...chosen.sort((a, b) => order(a) - order(b))]
}

/** 文字列から決まる疑似乱数（モックで、同じ人・同じ日なら同じミッションにする） */
export function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}
