import { api } from '../../api'
import { SPOTS } from '../../data/spots'

export interface TourStep {
  id: string
  /** 説明する画面。「次へ」「戻る」で、ちがう画面にいればここへ移動する */
  path: string
  /** 今いる画面が説明の画面か（省略時：path と同じ画面。path に ?tab= があればタブも比べる） */
  match?: (location: { pathname: string; search: string }) => boolean
  /** 今いる画面から、説明の画面への行き先を決める（省略時・undefined のとき：path）。今のスポットのままタブだけ変えるときに使う */
  pathFrom?: (location: { pathname: string; search: string }) => string | undefined
  title: string
  body: string | (() => string)
  /** 光らせる場所（data-tour の値） */
  target?: string
  /** タップの案内。光っている場所をタップすると、自動で次へ進む（advance: 'next' なら進まない） */
  tap?: string
  advance?: 'tap' | 'next'
}

const firstSpot = SPOTS[0]

const SPOT_PAGE = '/adventure/spots/'
/** スポットの画面の「チェックイン」のタブにいるか */
const onSpotCheckinTab = ({ pathname, search }: { pathname: string; search: string }) =>
  pathname.startsWith(SPOT_PAGE) && new URLSearchParams(search).get('tab') === 'checkin'
/** スポットの画面にいれば、そのスポットのチェックインのタブへ（ほかの画面なら undefined＝path へ） */
function spotCheckinTabPath({ pathname, search }: { pathname: string; search: string }): string | undefined {
  if (!pathname.startsWith(SPOT_PAGE)) return undefined
  const params = new URLSearchParams(search)
  params.delete('guide')
  params.set('tab', 'checkin')
  return `${pathname}?${params}`
}

/** 操作ガイド（管理者ツールから始める）で、アプリをひととおり見せる順番 */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    path: '/',
    title: 'EhimeWalk へようこそ！',
    body:
      '歩くとみかんポイント、観光スポットをめぐるとコインがたまり、限定アイテム・ガチャ・着せ替えが楽しめるアプリです。このガイドでは、テスト用の操作で、歩かなくても歩数を足したり、現地に行かなくてもチェックインを試したりできます。光っている場所を順番にタップしてみましょう。',
  },
  {
    id: 'today-steps',
    path: '/',
    target: 'today-steps',
    title: '今日の歩数',
    body: 'みかんのメーターに、今日の歩数と目標の達成率、あなたのキャラクターが出ます。輪がみかん色になったところが達成率です。スマホのセンサーで歩数を数え（アプリを開いている間、自動で計測）、100歩で1みかんポイントたまります。アプリを2日続けて開かないと、その間の歩数は数えません。みかんポイントは画面の上、コインの左に出ます。',
  },
  {
    id: 'demo-steps',
    path: '/',
    target: 'demo-steps-10000',
    tap: '「+1万」をタップ',
    title: '歩いたことにしてみよう',
    body: 'テスト用の操作で、今日の歩数を足せます。10,000歩で100みかんポイント。画面の上のみかんポイントが増えます。足した歩数は「テスト」として記録し、正式なランキングには入りません。',
  },
  {
    id: 'home-graph',
    path: '/',
    target: 'home-graph',
    tap: '「グラフを見る」をタップ',
    title: '今日の記録とグラフ',
    body: 'メーターの下には、今日の消費カロリー・移動距離・歩いた時間の目安が出ます。「グラフを見る」を押すと、歩数のグラフが開きます。',
  },
  {
    id: 'graph',
    path: '/steps',
    target: 'step-graph',
    title: '歩数のグラフ',
    body: '「7日間」「30日間」で毎日の歩数、「月別」で月ごとの合計を見られます。緑の点線が1日の目標です。',
  },
  {
    id: 'nav-adventure',
    path: '/steps',
    target: 'nav-/adventure',
    tap: '「冒険」をタップ',
    title: '冒険に出かけよう',
    body: '地図を見ながら、愛媛の観光スポットを歩いてめぐります。スポットに着くとコインがもらえます。',
  },
  {
    id: 'map',
    path: '/adventure',
    target: 'adventure-map',
    title: '冒険マップ（画面いっぱい）',
    body: '愛媛の20市町のスポットが地図に出ます。ピンの上のみかんの数が位です。現在地を表示すると、自分のまわりにオレンジの円（半径80m）が出て、円の中のスポットをタップするとチェックインできます。みかん3個は愛媛を代表する大スポット（はじめて200コイン、月1回150コイン）、みかん2個は中スポット（はじめて100コイン、3日あけて週1回75コイン）、みかん1個は近くのお店などの小スポット。大・中スポットの限定アイテムは、訪れたあとにみかんポイントで交換できます。拡大すると中スポット、さらに拡大すると近くのお店（小スポット・はじめて25コイン）も出ます。数字の丸はスポットのまとまりで、タップすると広がります。「絞り込み」で種類や地域を選べます。',
  },
  {
    // 2026-12-10 追加：地図の上の AI の入り口
    id: 'ai-shortcuts',
    path: '/adventure',
    target: 'adventure-ai',
    title: 'AIにおまかせ',
    body: '地図の上の2つのボタンでAIを使えます。「AI散策プラン」は、時間と興味を選ぶと、AIが散策のルートを提案します。「AI観光ガイド」は、スポットを選ぶと、AIが登録情報をもとに紹介します。どちらも1日5回までです。',
  },
  {
    id: 'open-list',
    path: '/adventure',
    target: 'adventure-sheet-toggle',
    tap: '「スポット一覧」をタップ',
    title: 'スポット一覧',
    body: '地図の下の「スポット一覧」で、スポットの一覧を開けます。一覧の上の🔍で名前を探したり、みかんのボタン（1個・2個・3個）で位ごとにしぼりこんだりできます。「◀ 地図」で地図にもどります。となりの「クエスト」からは、クエストの画面を開けます（あとで案内します）。',
  },
  {
    id: 'small-spots',
    path: '/adventure?sheet=spots',
    target: 'small-demo-arrive',
    tap: '「テスト：着いた」をタップ',
    title: '近くのお店が小スポットに',
    body: '近くのコンビニやお店が小スポットになります。テストでは、お店に着いたことにして試せます。',
  },
  {
    id: 'arrival',
    path: '/adventure',
    match: ({ pathname }) => pathname === '/adventure',
    target: 'arrival-checkin',
    tap: 'チェックインの結果を見る',
    advance: 'next',
    title: 'スポットに到着！',
    body: '現地では、自分のまわりのオレンジの円（半径80m）に入ったスポットが「タップ！」と光ります。タップするとクルンと回ってチェックインし、コインがもらえます（同じお店は10時間あけるとまた20コイン）。テストでも、ピンがクルンと回ってチェックインします。結果を見たら「次へ」。',
  },
  {
    id: 'spot',
    path: '/adventure?sheet=spots',
    target: 'spot-detail',
    tap: '「くわしく・チェックイン」をタップ',
    title: 'スポットを選ぶ',
    body: 'スポット一覧から、スポットのくわしい説明とチェックインの画面を開きます。',
  },
  {
    // スポットの画面ははじめ「AIガイド」のタブなので、チェックインのタブを開く（一覧で選んだスポットのまま）
    id: 'checkin',
    path: `/adventure/spots/${firstSpot.spotId}?tab=checkin`,
    match: onSpotCheckinTab,
    pathFrom: spotCheckinTabPath,
    target: 'demo-checkin',
    tap: 'テスト用のチェックインをタップ',
    advance: 'next',
    title: 'チェックイン',
    body: '本来は現地（地図のオレンジの円・半径80mの中）で、スポットをタップしてチェックインします。テストでは「現地にいるもの」としてチェックインでき、コインがもらえます。結果を見たら「次へ」。',
  },
  {
    // 交換のボタンも、チェックインのタブにある
    id: 'exchange',
    path: `/adventure/spots/${firstSpot.spotId}?tab=checkin`,
    match: onSpotCheckinTab,
    pathFrom: spotCheckinTabPath,
    target: 'exchange-item',
    tap: '「みかんポイントで交換する」をタップ',
    advance: 'next',
    title: '限定アイテムと交換',
    body: '訪れたスポットの限定アイテムは、歩いてためたみかんポイントで交換できます（R 30・SR 60・SSR 100）。交換したら「次へ」。',
  },
  {
    id: 'nav-gacha',
    path: `/adventure/spots/${firstSpot.spotId}`,
    match: ({ pathname }) => pathname.startsWith('/adventure/spots/'),
    target: 'nav-/gacha',
    tap: '「ガチャ」をタップ',
    title: 'ガチャへ行こう',
    body: 'スポットでもらったコインで、愛媛らしいドット絵の衣装やペットが手に入ります。',
  },
  {
    id: 'gacha-draw',
    path: '/gacha',
    target: 'gacha-draw',
    tap: '「1回引く」をタップ',
    title: 'ガチャを引く',
    body: '1回50コインで、課金はありません。抽選はサーバーで行い、排出確率も画面に出しています。コインは、スポットとクエストでもらえます（足りないときは、管理者ツールのテスト用の操作で足せます）。',
  },
  {
    id: 'gacha-wear',
    path: '/gacha',
    target: 'gacha-wear',
    tap: '「すぐに装備する」をタップ',
    title: '手に入れた衣装を着る',
    body: 'カプセルが開いたら、「すぐに装備する」でキャラクターがその衣装に着替えます。',
  },
  {
    id: 'wardrobe-tab',
    path: '/gacha',
    target: 'gacha-tab-wardrobe',
    tap: '「着せ替え」をタップ',
    title: '着せ替え',
    body: '頭・髪・上・下・靴・アクセサリー・背景・ペットの8か所を、自由に着せ替えられます。交換した限定アイテムも、ここで着られます。',
  },
  {
    id: 'wardrobe',
    path: '/gacha/wardrobe',
    target: 'wardrobe-items',
    title: '持ち物から選ぶ',
    body: '「装備する場所」を選んで、持ち物をタップすると着替えます。変更はすぐに保存されます。',
  },
  {
    id: 'nav-adventure-again',
    path: '/gacha/wardrobe',
    target: 'nav-/adventure',
    tap: '「冒険」をタップ',
    title: 'もう一度、冒険へ',
    body: 'クエストは、冒険の地図の画面から開きます。下のメニューの「冒険」をタップしてください。',
  },
  {
    id: 'nav-quests',
    path: '/adventure',
    target: 'adventure-quests',
    tap: '「クエスト」をタップ',
    title: 'クエストへ',
    body: '地図の上の「クエスト」には、通常クエスト（デイリー・メイン）、みんなで挑戦するグローバルクエスト、AIが作る散策クエストがあります。',
  },
  {
    // 2026-12-11：ログインボーナス（マイページ）は、デイリークエストの「アプリをひらく」になった
    id: 'daily',
    path: '/adventure/quests',
    match: ({ pathname, search }) => pathname === '/adventure/quests' && !new URLSearchParams(search).has('tab') && !new URLSearchParams(search).has('view'),
    target: 'daily-login',
    tap: '「アプリをひらく」を受け取る',
    advance: 'next',
    title: 'デイリークエスト',
    body: '毎日4つの軽いミッションが出ます（1つは「アプリをひらく」、ほかの3つは日によって変わります）。1つクリアするごとにみかんポイント10、4つ全部クリアするとコイン50枚。まずは「アプリをひらく」の「受け取る」をタップ。受け取り済みのときは「次へ」で進んでください。',
  },
  {
    id: 'main-tab',
    path: '/adventure/quests',
    target: 'normal-tab-main',
    tap: '「メインクエスト」をタップ',
    title: 'メインクエストへ',
    body: '次は、ずっと続くメインクエストです。',
  },
  {
    id: 'main',
    path: '/adventure/quests?view=main',
    target: 'main-quests',
    title: 'メインクエスト',
    body: '第1章から第6章まで、章が進むほどむずかしくなります。歩数・スポット・チェックインなどのクエストを全部クリアし、最後に章のゴールの大スポット（みかん3個）をおとずれると、次の章が開きます。報酬はコインです。',
  },
  {
    id: 'global-tab',
    path: '/adventure/quests?view=main',
    target: 'quests-tab-global',
    tap: '「グローバルクエスト」をタップ',
    title: 'グローバルクエストへ',
    body: '次は、利用者全員で挑戦するクエストです。',
  },
  {
    id: 'quests',
    path: '/adventure/quests?tab=global',
    target: 'quests-tab',
    title: 'グローバルクエスト',
    body: '利用者全員が同じクエストに挑戦します。「みんなで愛媛50万歩」のように、全員の歩数を合わせる目標もあります。達成したら報酬を受け取れます。',
  },
  {
    id: 'ai-tab',
    path: '/adventure/quests?tab=global',
    target: 'quests-tab-ai',
    tap: '「AIクエスト」をタップ',
    title: 'AIクエスト',
    body: 'AIが、あなたの条件に合わせて散策コースを作ります。',
  },
  {
    id: 'ai',
    path: '/adventure/quests?tab=ai',
    target: 'ai-submit',
    tap: '条件を選んで、ここをタップ',
    advance: 'next',
    title: 'AIが散策コースを提案',
    body: '出発地点・時間・ジャンルを選ぶと、Amazon Bedrock の AI が、登録スポットの中から巡る順番と紹介文を作ります（数秒〜20秒・1日5回まで）。提案を見たら「次へ」。',
  },
  {
    id: 'nav-friends',
    path: '/adventure/quests',
    match: ({ pathname }) => pathname === '/adventure/quests',
    target: 'nav-/global',
    tap: '「グローバル」（地球）をタップ',
    title: 'グローバル',
    body: '下のメニューの地球「グローバル」に、フレンドとランキングがまとまっています。上には、今週の歩数・順位・フレンドの数が出ます。',
  },
  {
    id: 'friend-add',
    path: '/global',
    target: 'friend-add',
    title: 'フレンドを追加',
    body: () =>
      api.mode === 'supabase'
        ? '友だちのフレンドIDを入れて「探す」。試しに ABCD-2345 を入れると、発表用のアカウントとすぐにフレンドになれます。'
        : '友だちのフレンドIDを入れて「探す」。この版では、下の「試しに使えるフレンドID」で試せます。',
  },
  {
    id: 'nav-ranking',
    path: '/global',
    target: 'global-tab-ranking',
    tap: '「ランキング」のタブをタップ',
    title: 'ランキング',
    body: '週間歩数で、ほかの利用者やフレンドと競います。',
  },
  {
    id: 'ranking',
    path: '/global?tab=ranking',
    target: 'ranking-tab',
    title: '3つのランキング',
    body: '全ユーザー・愛媛県・フレンドの3種類で、毎週月曜に新しい週が始まります。テストで足した歩数と管理者のアカウントは、正式な順位に入りません。',
  },
  {
    id: 'nav-mypage',
    path: '/global?tab=ranking',
    target: 'nav-/mypage',
    tap: '「マイページ」をタップ',
    title: 'マイページ',
    body: '名前・見た目・1日の目標・称号などを変えられます。図鑑と設定も、ここから開きます。',
  },
  {
    id: 'mypage-zukan',
    path: '/mypage',
    target: 'mypage-menu-zukan',
    tap: '「図鑑」をタップ',
    title: '図鑑を開く',
    body: 'マイページの右上の「図鑑」から、訪れたスポットの図鑑を開けます。',
  },
  {
    id: 'zukan',
    path: '/mypage/zukan',
    target: 'zukan-summary',
    title: '愛媛冒険図鑑',
    body: '訪れた大スポット・中スポットが、市町ごとに図鑑に載ります。まだのスポットはシルエットとヒントだけが見えます。',
  },
  {
    id: 'settings',
    path: '/mypage',
    target: 'mypage-settings',
    tap: '「設定」をタップ',
    title: '設定',
    body: '右上の「設定」から、歩数のセンサー・地図の現在地・音・ランキングへの参加・データの削除などを変えられます。ホームの右上の「設定」も、同じ画面を開きます。',
  },
  {
    id: 'mypage',
    path: '/mypage/settings',
    target: 'tour-replay',
    title: 'ガイドはいつでも見られます',
    body: 'このガイドは、管理者ツールの「操作ガイドを最初から見る」から、もう一度見られます。「発表用のデータ」では、途中まで遊んだ状態のデータでも試せます。',
  },
  {
    id: 'finish',
    path: '/',
    title: 'おつかれさまでした！',
    body: 'これで EhimeWalk をひととおり体験しました。歩いてみかんポイントをためる → 観光スポットでコインと限定アイテム → ガチャ・着せ替え → 図鑑・ランキング、の流れで、健康と愛媛の観光を一緒に楽しめます。',
  },
]

/** 今いる画面から、そのステップの画面へ移るときの行き先 */
export function stepPathFrom(step: TourStep, location: { pathname: string; search: string }): string {
  return step.pathFrom?.(location) ?? step.path
}

/** 今いる画面が、そのステップの画面か */
export function isOnStepPage(step: TourStep, location: { pathname: string; search: string }): boolean {
  if (step.match) return step.match(location)
  const url = new URL(step.path, 'https://example.invalid')
  if (url.pathname !== location.pathname) return false
  const current = new URLSearchParams(location.search)
  for (const [key, value] of url.searchParams) {
    const actual = current.get(key)
    if (actual !== value) return false
  }
  return true
}
