// 画面とデータ取得の境界。フェーズ1 は MockGameApi、フェーズ2 で HttpGameApi に切り替える。
// ポイント・ガチャ・チェックイン判定・アイテム付与など、結果を決める処理はすべて API（サーバー）側で行う。
import type { CommonQuest } from '../domain/commonQuests'
import type { DailyMission } from '../domain/dailyMissions'
import type { MainQuest } from '../domain/mainQuests'
import type { MissionKind } from '../domain/mission'
import type { TitleStatus } from '../domain/titles'
import type {
  Appearance,
  Character,
  DateKey,
  EquipSlot,
  StepRecord,
  StepSource,
  UserProfile,
  SpotTier,
  Visit,
  VisitVia,
  WalkingLoad,
} from '../domain/types'

export type ApiMode = 'mock' | 'aws' | 'supabase'

export interface StepSyncResult {
  source: StepSource
  syncedDays: number
  /** 今回の同期で新たに付与されたみかんポイント（100 歩 = 1） */
  awardedPoints: number
  syncedAt: string
}

export interface PointBalance {
  /** 所持コイン（スポットの報酬・クエストでもらう。ガチャに使う） */
  balance: number
  /** 所持みかんポイント（歩数でもらう。限定アイテムの交換に使う） */
  mikanPoints: number
  /** 今日の歩数でもらったみかんポイント（1 日の上限は無い） */
  todayStepPoints: number
  /** 今日のデイリークエスト「アプリをひらく」（いままでのログインボーナス）を受け取り済みか */
  loginBonusClaimedToday: boolean
  /** 「アプリをひらく」でもらえるみかんポイント */
  loginBonusAmount: number
}

export interface QuestSpot {
  spotId: string
  name: string
  municipality: string
  /** 限定アイテム（中スポットは null） */
  rewardItemId: string | null
  /** 登録情報をもとにした紹介文 */
  intro: string
  /** 前の地点からの距離の目安（m）。最初のスポットが出発地点の場合は 0 */
  legM: number
}

export interface QuestEstimate {
  /**
   * straight_line：直線距離 × 迂回係数からの目安（経路検索をしていない）
   * route：経路検索サービスで計算した値（フェーズ2 以降）
   */
  basis: 'straight_line' | 'route'
  distanceM: number
  steps: number
  minutes: number
}

export interface QuestSuggestion {
  questId: string
  title: string
  summary: string
  /** なぜこのクエストを提案したか */
  reason: string
  /** 出発地点の表示名（例：「松山城周辺」「現在地」） */
  startLabel: string
  spots: QuestSpot[]
  /** 2 か所以上のときだけ計算する。1 か所のみの場合は null */
  estimate: QuestEstimate | null
  /** 実際の徒歩経路を確認するための外部地図の URL */
  mapsUrl: string | null
  generatedBy: 'mock' | 'bedrock'
}

export interface GachaDrawResult {
  itemId: string
  /** すでに持っていたアイテムなら true（所持品は増えず、レア度に応じたコインに変換する） */
  isDuplicate: boolean
  cost: number
  /** 重複時にコインへ変換した額（重複でなければ 0） */
  refund: number
  /** 重複時に、コインに足してもらったみかんポイント（重複でなければ 0。023 より前のサーバーでは 0） */
  mikanRefund: number
  /** 抽選後の所持コイン */
  balance: number
}

/** デモ操作の履歴 */
export interface DemoHistoryEntry {
  id: string
  kind: 'coins' | 'steps'
  /** 追加したコイン数、または歩数 */
  amount: number
  /** コインの追加ではコインの額、歩数の追加では付与されたみかんポイント */
  awardedCoins: number
  createdAt: string
}

export const DEMO_COIN_AMOUNTS = [100, 500, 1000] as const
export const DEMO_STEP_AMOUNTS = [100, 1000, 5000, 10000] as const
export type DemoCoinAmount = (typeof DEMO_COIN_AMOUNTS)[number]
export type DemoStepAmount = (typeof DEMO_STEP_AMOUNTS)[number]

/**
 * 動作確認・発表用のテスト操作。管理者だけが使える（サーバーが管理者かを確かめる。017）。
 * テストで追加した歩数は記録上区別し、正式ランキングには入れない。
 */
export interface DemoTools {
  addCoins(amount: DemoCoinAmount): Promise<PointBalance>
  /** 今日の歩数を増やし、通常の規則（100 歩 = 1 みかんポイント、上限なし）でみかんポイントを付与する */
  addSteps(steps: DemoStepAmount): Promise<{ todaySteps: number; awardedPoints: number; balance: PointBalance }>
  getHistory(limit?: number): Promise<DemoHistoryEntry[]>
  /**
   * 発表用：いまのデータを消して、途中まで遊んだ状態（キャラクター作成済み・過去 7 日分の歩数・
   * コイン・アイテム・訪問済みスポット 1 か所）にする
   */
  prepareShowcase(): Promise<void>
}

export interface InventoryItem {
  itemId: string
  /** 最初に手に入れた日時（ISO 8601）。初期衣装はデータ作成日時 */
  acquiredAt: string
}

export type BalanceListener = (balance: PointBalance) => void

export interface SpotItemExchangeResult {
  itemId: string
  /** 今回交換したか（すでに持っていたら false） */
  exchanged: boolean
  alreadyOwned: boolean
  /** 使ったみかんポイント（交換しなかったら 0） */
  cost: number
  balance: PointBalance
}

// ---------- プロフィール・キャラクター ----------

export interface SessionData {
  profile: UserProfile
  character: Character
  titles: TitleStatus[]
}

export interface OnboardingInput {
  username: string
  characterName: string
  appearance: Appearance
  topItemId: string
  bottomItemId: string
}

export interface ProfilePatch {
  username?: string
  /**
   * 保存しない。ユーザー名と一緒に送ると、サーバーが名前の決まりの判定に使う（018）。
   * 名前「admin」＋ユーザー名「合言葉」で管理者、名前とユーザー名が「demo」「デモ」でテスト用のアカウント
   */
  characterName?: string
  dailyGoal?: number
  ehimeRankingOptIn?: boolean
  reduceGachaEffects?: boolean
  titleId?: string
}

export interface CharacterPatch {
  name?: string
  appearance?: Partial<Appearance>
}


// ---------- ランキング ----------

export type RankingScope = 'all' | 'ehime' | 'friends'

export interface RankingEntry {
  rank: number
  userId: string
  username: string
  character: Character
  weeklySteps: number
  title: string
  isMe: boolean
  /** モックのサンプルユーザー */
  isSample: boolean
}

export interface RankingResult {
  scope: RankingScope
  /** 週の月曜日（JST） */
  weekStart: DateKey
  entries: RankingEntry[]
  me: {
    weeklySteps: number
    /** 正式ランキングの対象か（デモデータは対象外） */
    eligible: boolean
    /**
     * 自分の順位（上位 100 人の外でも本当の順位。020 より前のサーバーでは上位 100 人の中でだけ数えた値）。
     * 対象外の場合は、自分の歩数を入れたら何位に相当するか（参考）
     */
    referenceRank: number
    /**
     * demo_data：デモで作った・追加した歩数を含む
     * unverified：端末のセンサーで数えた歩数（不正防止の仕組みができるまで正式な順位に入れない）
     * not_opted_in：愛媛県ランキングに参加していない
     */
    excludedReason?: 'demo_data' | 'unverified' | 'not_opted_in'
  }
}

export type CheerReaction = 'nice' | 'fight' | 'thanks'

// ---------- フレンド ----------

/** 相手との関係。pending_sent：自分が申請中、pending_received：相手から申請が届いている、blocked：自分がブロックしている */
export type FriendRelation = 'none' | 'friend' | 'pending_sent' | 'pending_received' | 'self' | 'blocked'

export interface FriendEntry {
  userId: string
  username: string
  character: Character
  title: string
  /** 今週（月曜から）の歩数。フレンドにだけ見せる */
  weeklySteps: number | null
  relation: FriendRelation
  /** フレンドになった日時・申請した日時 */
  since: string
  /** 自分がこの相手に送った応援の回数（これまでの合計） */
  cheersSent: number
  /** 自分がこの相手に、今日（日本時間）送った応援の回数。020 より前のサーバーでは届かない */
  cheersToday?: number
  isSample: boolean
}

/** 届いた応援（直近 7 日） */
export interface ReceivedCheer {
  cheerId: string
  fromUserId: string
  fromUsername: string
  reaction: CheerReaction
  /** 送られた日時（ISO 8601） */
  sentAt: string
  /** もう見た応援か（mark_cheers_seen を呼んだ時刻より前） */
  seen: boolean
}

/** ブロックしている相手 */
export interface BlockedUser {
  userId: string
  username: string
  character: Character
  title: string
  blockedAt: string
}

export interface FriendsData {
  myFriendCode: string
  friends: FriendEntry[]
  /** 届いた申請 */
  incoming: FriendEntry[]
  /** 送った申請（承認待ち） */
  outgoing: FriendEntry[]
  /** フレンドにできる最大の人数 */
  limit: number
  /** モックだけ：試しに申請できるサンプルユーザーのフレンドコード */
  sampleCodes: { username: string; friendCode: string }[]
  /** 同じフレンドに 1 日に送れる応援の回数（020 より前のサーバーでは届かない。届かなければ 3） */
  cheerLimit?: number
  /** 届いた応援（新しい順・直近 7 日） */
  receivedCheers?: ReceivedCheer[]
  /** まだ見ていない応援の数 */
  unseenCheers?: number
  /** ブロックしている相手 */
  blocked?: BlockedUser[]
}

/** 下のメニュー（グローバル）のしるし */
export interface SocialBadge {
  /** 届いたフレンド申請の数 */
  incomingRequests: number
  /** まだ見ていない応援の数 */
  unseenCheers: number
}

/** フレンドコードで見つかった相手（位置情報や訪問先は含めない） */
export interface FriendCandidate {
  userId: string
  username: string
  character: Character
  title: string
  relation: FriendRelation
}

// ---------- 観光 ----------

export interface CheckInRequest {
  spotId: string
  latitude: number
  longitude: number
  accuracyM: number
  via: VisitVia
  questId?: string
  /** モック専用：現地にいなくても動作を確認するためのデモ用チェックイン */
  demoLocation?: boolean
}

export type CheckInResult =
  | {
      status: 'success'
      distanceM: number
      visit: Visit
      /**
       * チェックインで獲得した限定アイテム。2026-12-04（012）からは付与しないので、いつも null。
       * 限定アイテムは、訪れたあとに exchangeSpotItem でみかんポイントと交換する
       */
      rewardItemId: string | null
      firstVisit: boolean
      /** スポットの大きさ */
      tier: Exclude<SpotTier, 'small'>
      /** 今回もらえたコイン（再獲得の条件を満たしていなければ 0） */
      rewardCoins: number
      /** 今回のコインが初回の報酬か（初回 → 再獲得で額が違う） */
      firstReward?: boolean
      /** 再獲得の条件をまだ満たしていない */
      alreadyClaimed?: boolean
      /** 次に再獲得できる日時（ISO 8601。分からなければ null） */
      nextRewardAt?: string | null
    }
  | { status: 'too_far'; distanceM: number; allowedM: number }
  | { status: 'low_accuracy'; accuracyM: number }

/** 小スポット（近くのお店）。OpenStreetMap の情報から作る */
export interface SmallSpot {
  /** OpenStreetMap の ID（例：node/123456） */
  osmId: string
  name: string
  /** コンビニ・カフェなど（表示用の日本語） */
  category: string
  /** 分類のコード（convenience・park など。domain/spotCategories.ts） */
  categoryCode?: string
  municipalityCode?: string
  latitude: number
  longitude: number
}

export interface SmallSpotCheckInRequest {
  spot: SmallSpot
  latitude: number
  longitude: number
  accuracyM: number
  /** 管理者だけ：お店にいなくても着いたものとして試す */
  demoLocation?: boolean
}

export interface SmallSpotActivity {
  /** 報酬を受け取った回数（同じ場所の再獲得も数える） */
  totalVisits: number
  /** 行ったことのある場所の数 */
  distinctPlaces: number
  /** 今週（月曜から）の回数 */
  thisWeek: number
}

export interface SpotStatus {
  spotId: string
  /** 訪れた日時（まだなら null） */
  visitedAt: string | null
  /** 次に受け取れる報酬が初回の報酬か */
  firstReward: boolean
  /** 次に受け取れるコイン */
  rewardCoins: number
  /** いま報酬を受け取れるか */
  claimable: boolean
  /** 受け取れないとき、次に受け取れる日時 */
  nextRewardAt: string | null
}

export interface SmallSpotStatus {
  /** いまは報酬を受け取れないお店（osmId。前に受け取ってから 10 時間たっていない） */
  claimedToday: string[]
  /** 今日、報酬を受け取った小スポットの数 */
  todayCount: number
  dailyLimit: number
}

export type SmallSpotCheckInResult =
  | {
      status: 'success'
      distanceM: number
      rewardCoins: number
      /** 再獲得までの時間がまだたっていない（コインなし） */
      alreadyToday: boolean
      todayCount: number
      dailyLimit: number
      /** 次に受け取れる日時（ISO 8601） */
      nextRewardAt?: string | null
    }
  | { status: 'limit_reached'; todayCount: number; dailyLimit: number }
  | { status: 'too_far'; distanceM: number; allowedM: number }
  | { status: 'low_accuracy'; accuracyM: number }

export interface SpotGuideSection {
  heading: string
  /** 登録情報が無い場合は null（推測で埋めない） */
  body: string | null
}

export interface SpotGuide {
  spotId: string
  sections: SpotGuideSection[]
  sources: { label: string; url: string }[]
  generatedBy: 'mock' | 'bedrock'
}

// ---------- AI ----------

export interface QuestRequest {
  /** 登録スポットの ID、または 'current'（現在地） */
  startSpotId: string | 'current'
  currentLocation?: { latitude: number; longitude: number }
  minutes: number
  interests: string[]
  load: WalkingLoad
}

export type QuestGenerationResult =
  | { status: 'ok'; quest: QuestSuggestion; remainingToday: number }
  | {
      status: 'no_spots'
      nearest: { spotId: string; name: string; distanceM: number } | null
      remainingToday: number
    }
  | { status: 'quota_exceeded'; remainingToday: 0 }

export interface WeeklyMission {
  kind: MissionKind
  targetSteps: number
  message: string
  /** 今週の歩き方のコツ（AI が書いたときだけ） */
  advice?: string
  average7Days: number
  currentGoal: number
  generatedBy: 'mock' | 'bedrock'
}

/** みんな共通のクエストの、自分の進み具合 */
export interface CommonQuestStatus {
  quest: CommonQuest
  /** 歩数、または訪れたスポットの数。community_steps はみんなの合計歩数 */
  progress: number
  completed: boolean
  /** この期間の報酬を受け取り済みか */
  claimed: boolean
  /** community_steps：自分の今週の歩数（報酬の条件） */
  myContribution?: number
  /** community_steps：参加している人数 */
  participants?: number
  /** visit_spots：訪問済みのスポット */
  visitedSpotIds?: string[]
  /** 次にリセットされる日（daily・weekly のみ） */
  resetsOn?: DateKey
}

export interface QuestClaimResult {
  reward: number
  balance: PointBalance
  quests: CommonQuestStatus[]
}

// ---------- 通常クエスト：デイリークエスト・メインクエスト（supabase/migrations/026_quests_v2.sql） ----------

export interface DailyMissionStatus {
  mission: DailyMission
  /** 今日の進み具合（歩数・回数） */
  progress: number
  completed: boolean
  /** 報酬（みかんポイント）を受け取り済みか */
  claimed: boolean
}

/** 今日のデイリークエスト（4 つ） */
export interface DailyMissionBoard {
  date: DateKey
  missions: DailyMissionStatus[]
  /** 1 つクリアするともらえるみかんポイント */
  rewardMikanPoints: number
  /** 全部クリアするともらえるコイン */
  allClearCoins: number
  /** 全部クリアのコインを受け取り済みか */
  allClearClaimed: boolean
  /** 次に新しくなる日 */
  resetsOn: DateKey
}

export interface DailyMissionClaimResult {
  mikanReward: number
  /** 最後の 1 つを受け取って全部クリアになったときのコイン（ほかは 0） */
  coinReward: number
  balance: PointBalance
  board: DailyMissionBoard
}

export interface MainQuestStatus {
  quest: MainQuest
  progress: number
  completed: boolean
  claimed: boolean
}

export interface MainQuestBoard {
  /** 章ごと：開いているか（前の章を全部クリアした）・全部クリアしたか */
  chapters: { chapter: number; unlocked: boolean; cleared: boolean }[]
  quests: MainQuestStatus[]
}

export interface MainQuestClaimResult {
  reward: number
  balance: PointBalance
  board: MainQuestBoard
}

// ---------- 管理者ツール（supabase/migrations/017_admin_tools.sql） ----------

/** 管理者の集計（管理者・デモ用アカウントは入れない） */
export interface AdminDashboard {
  generatedAt: string
  today: DateKey
  users: { total: number; newToday: number; new7d: number; excluded: number }
  active: { today: number; d7: number; d30: number }
  steps: { today: number; d7: number; avgPerUserDay7d: number; bySource7d: Record<string, number> }
  checkIns: { today: number; d7: number; small7d: number; spot7d: number; verified7d: number }
  visits: { total: number; viaAiQuest: number; viaList: number; municipalities: number }
  aiQuests7d: number
  gachaDraws7d: number
  iphoneImports7d: number
  /** 直近 14 日（古い順） */
  daily: { date: DateKey; activeUsers: number; steps: number; checkIns: number; newUsers: number }[]
  topSpots: { spotId: string; name: string; tier: SpotTier; municipality: string; visits: number; viaAiQuest: number }[]
  /** 直近 30 日のチェックイン（市町ごと） */
  byMunicipality: { municipality: string; visits: number }[]
}

/** フレンドIDで調べた利用者（位置は持っていないので出ない） */
export interface AdminUserLookup {
  found: boolean
  profile?: UserProfile & { isDemo?: boolean; isAdmin?: boolean; isTester?: boolean }
  balance?: PointBalance
  lastActive?: DateKey | null
  activeDays?: number
  steps7d?: { date: DateKey; steps: number; source: StepSource; verification: string }[]
  visits?: number
  checkIns7d?: number
  friends?: number
  gachaDraws?: number
  lastIphoneImport?: string | null
}

/** 管理者だけが使える操作（管理者のアカウントのときだけ api.admin が null でない） */
export interface AdminApi {
  getDashboard(): Promise<AdminDashboard>
  findUser(friendCode: string): Promise<AdminUserLookup>
  /** 発表用のフレンドID（ABCD-2345）を自分のアカウントにする */
  takePresenterCode(): Promise<void>
  /** 不適切な名前を直す（フレンドIDで指定。直した名前は、本人が次に変えるまで残る）。調べた結果を返す */
  renameUser(friendCode: string, username: string): Promise<AdminUserLookup>
}

export interface StepImportToken {
  token: string
  expiresAt: string
}

export interface StepImportStatus {
  /** 最後に取り込んだ時刻（ISO 8601）。まだなら null */
  lastImportedAt: string | null
  lastImportedDays: number | null
  /** 取り込んだときの今日の歩数 */
  lastTodaySteps: number | null
}

/** 自分の利用状況（効果検証の個人版） */
export interface ActivitySummary {
  activeDays: number
  goalAchievedDays: number
  recordedDays: number
  questGenerations: number
  visitsViaQuest: number
  visitsViaList: number
  gachaDraws: number
}

export interface GameApi {
  readonly mode: ApiMode
  /** 進行状況を端末に保存できるか。false のときは再読み込みで消える（画面で知らせる） */
  readonly persistent: boolean
  getProfile(): Promise<UserProfile>
  getCharacter(): Promise<Character>
  /** 歩数プロバイダーから歩数を取り込み、サーバー側の規則でポイントを付与する */
  syncSteps(): Promise<StepSyncResult>
  getStepRecords(from: DateKey, to: DateKey): Promise<StepRecord[]>
  getPointBalance(): Promise<PointBalance>
  getRecommendedQuest(): Promise<QuestSuggestion>
  /** 通常ガチャを 1 回引く。ポイント消費・アイテム追加・返還はまとめて保存する */
  drawGacha(): Promise<GachaDrawResult>
  /** 所持アイテムの一覧 */
  getInventory(): Promise<InventoryItem[]>
  /** スロットにアイテムを装備する。itemId が null なら外す。所持していないアイテムは装備できない */
  equipItem(slot: EquipSlot, itemId: string | null): Promise<Character>
  /**
   * 所持コインが変わったときに呼ばれる（歩数の付与・ガチャ・重複変換・デモ操作）。
   * ヘッダーと各画面が同じ残高を表示するために使う。戻り値の関数で登録を解除する
   */
  onBalanceChange(listener: BalanceListener): () => void
  /**
   * テスト用の操作（コイン・歩数の追加など）。公開版（Supabase）では管理者のアカウントのときだけ null でない。
   * 画面に出すのは、管理者ツールで「テスト用の操作を画面に出す」をオンにしたときだけ（features/admin/testMode.ts）
   */
  readonly demo: DemoTools | null

  // ---- プロフィール・キャラクター ----
  /** プロフィール・キャラクター・称号をまとめて取得する（全画面で共有する） */
  getSession(): Promise<SessionData>
  /** 初回のキャラクター作成 */
  completeOnboarding(input: OnboardingInput): Promise<SessionData>
  updateProfile(patch: ProfilePatch): Promise<SessionData>
  updateCharacter(patch: CharacterPatch): Promise<Character>

  // ---- ランキング ----
  getRanking(scope: RankingScope): Promise<RankingResult>
  /** 応援はフレンドにだけ、決まった種類だけ送れる */
  sendCheer(friendUserId: string, reaction: CheerReaction): Promise<void>

  // ---- フレンド ----
  getFriends(): Promise<FriendsData>
  /** フレンドコードで相手を探す。見つからなければ null */
  findUserByFriendCode(friendCode: string): Promise<FriendCandidate | null>
  sendFriendRequest(friendCode: string): Promise<FriendsData>
  /** 届いた申請に答える（accept=false なら見送る） */
  respondFriendRequest(userId: string, accept: boolean): Promise<FriendsData>
  /** フレンドの解除、または送った申請の取り消し */
  removeFriend(userId: string): Promise<FriendsData>
  /** ブロックする（フレンド・申請中の状態はなくなる。相手には知らせない） */
  blockUser(userId: string): Promise<FriendsData>
  unblockUser(userId: string): Promise<FriendsData>
  /** 届いた応援を、いまの時刻まで見たことにする */
  markCheersSeen(): Promise<void>
  /** 下のメニューのしるし（届いた申請の数・まだ見ていない応援の数） */
  getSocialBadge(): Promise<SocialBadge>

  // ---- 観光 ----
  getVisits(): Promise<Visit[]>
  /** 位置の判定と報酬の付与はサーバー側で行う。座標は保存しない */
  checkIn(request: CheckInRequest): Promise<CheckInResult>
  /**
   * 訪れた中・大スポットの限定アイテムを、みかんポイントで交換する（価格はレア度で決まる。サーバーで判定）。
   * 訪れていない・ポイントが足りないときは ApiError。すでに持っていれば何もしない（alreadyOwned）
   */
  exchangeSpotItem(spotId: string): Promise<SpotItemExchangeResult>
  /** 小スポット（近くのお店）に着いた。コインは同じお店で 1 日 1 回、1 日の回数に上限あり。座標は保存しない */
  checkInSmallSpot(request: SmallSpotCheckInRequest): Promise<SmallSpotCheckInResult>
  getSmallSpotStatus(): Promise<SmallSpotStatus>
  /** 中・大スポット（200 件まで）の、いま報酬を受け取れるか・次に受け取れる日時 */
  getSpotStatuses(spotIds: readonly string[]): Promise<SpotStatus[]>
  /** 小スポットの訪問の実績（図鑑の収集率とは別に、日常の活動として出す） */
  getSmallSpotActivity(): Promise<SmallSpotActivity>
  getSpotGuide(spotId: string): Promise<SpotGuide>

  // ---- AI ----
  generateQuest(request: QuestRequest): Promise<QuestGenerationResult>

  // ---- みんな共通のクエスト ----
  getCommonQuests(): Promise<CommonQuestStatus[]>
  /** 達成したクエストの報酬を受け取る（期間ごとに 1 回）。達成の判定はサーバー側で行う */
  claimCommonQuest(questId: string): Promise<QuestClaimResult>

  // ---- 通常クエスト ----
  /** 今日のデイリークエスト（はじめて開いたときに、その日の 4 つが決まる） */
  getDailyMissions(): Promise<DailyMissionBoard>
  /** クリアしたミッションの報酬（みかんポイント）を受け取る。4 つ目でコインも。判定はサーバー側で行う */
  claimDailyMission(missionId: string): Promise<DailyMissionClaimResult>
  getMainQuests(): Promise<MainQuestBoard>
  /** クリアしたメインクエストの報酬（コイン）を受け取る（1 回だけ。開いていない章は受け取れない） */
  claimMainQuest(questId: string): Promise<MainQuestClaimResult>

  getWeeklyMission(): Promise<WeeklyMission>
  getActivitySummary(): Promise<ActivitySummary>

  /** 管理者ツール。管理者のアカウントのときだけ null でない（get_session のあとに決まる） */
  readonly admin: AdminApi | null

  /**
   * iPhone のヘルスケアの歩数を「ショートカット」で取り込むための、10 分だけ使える 1 回限りの合言葉を作る。
   * 公開版（Supabase）だけ。モックでは ApiError（ショートカットがモックのサーバーに送れないため）
   */
  createStepImportToken(): Promise<StepImportToken>
  /** 最後にショートカットで取り込んだ時刻と結果 */
  getStepImportStatus(): Promise<StepImportStatus>

  /** アカウントと関連データをすべて削除する */
  deleteAllData(): Promise<void>
}

export type ApiErrorCode =
  | 'network'
  | 'insufficient_points'
  | 'item_not_owned'
  | 'invalid_slot'
  | 'storage_failed'
  | 'demo_unavailable'
  | 'invalid_input'
  | 'not_found'
  | 'sensor_unavailable'

/** 利用者に見せてよいエラー */
export class ApiError extends Error {
  readonly userMessage: string
  readonly code: ApiErrorCode

  constructor(userMessage: string, options?: { cause?: unknown; code?: ApiErrorCode }) {
    super(userMessage, options)
    this.name = 'ApiError'
    this.userMessage = userMessage
    this.code = options?.code ?? 'network'
  }
}

/** 想定外のエラーの詳細は利用者に見せず、決まった文言にする */
export function toUserMessage(error: unknown, fallback = '処理に失敗しました。時間をおいて、もう一度お試しください。'): string {
  return error instanceof ApiError ? error.userMessage : fallback
}
