import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api, type CheerReaction, type FriendsData, type RankingEntry, type RankingResult, type RankingScope } from '../api'
import { Tabs } from '../components/Tabs'
import { Badge, Card, ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { formatMonthDay } from '../domain/date'
import { CharacterAvatar } from '../features/character/CharacterAvatar'
import { CheerButtons } from '../features/friends/CheerButtons'
import { confirmBlock, DEFAULT_CHEER_LIMIT } from '../features/friends/friendRules'
import { useAction } from '../hooks/useAction'
import { useAsyncData } from '../hooks/useAsyncData'
import { usePopover } from '../hooks/usePopover'

/** オンライン（Supabase）で、実際の利用者のランキングを表示しているか */
const ONLINE = api.mode !== 'mock'

const TABS: { id: RankingScope; label: string }[] = [
  { id: 'all', label: '全ユーザー' },
  { id: 'ehime', label: '愛媛県' },
  { id: 'friends', label: 'フレンド' },
]

const DESCRIPTIONS: Record<RankingScope, string> = {
  all: 'アプリを使っている全員の週間歩数ランキングです。',
  ehime: '愛媛県ランキングへの参加を選んだ人どうしのランキングです。',
  friends: 'フレンド登録した人どうしのランキングです。',
}

/** はじめに出す人数と、「もっと見る」で増やす人数 */
const FIRST_ROWS = 10
const MORE_ROWS = 20

/** 上から visible 人。自分がその外にいれば、最後に自分を足す（自分の行はいつも見える） */
function shownEntries(entries: readonly RankingEntry[], visible: number): RankingEntry[] {
  const top = entries.slice(0, visible)
  const me = entries.find((e) => e.isMe)
  return me && !top.includes(me) ? [...top, me] : top
}

const RANK_STYLES: Record<number, string> = {
  1: 'bg-mikan-400 text-white',
  2: 'bg-gray-300 text-ink',
  3: 'bg-[#d39a6a] text-white',
}

/** 行の「…」：ブロック */
function RowMenu({ entry, onBlock, disabled }: { entry: RankingEntry; onBlock: () => void; disabled: boolean }) {
  const { open: popoverOpen, close: closePopover, rootRef: popoverRoot, triggerRef: popoverTrigger, triggerProps: popoverTriggerProps, panelProps: popoverPanelProps } = usePopover()
  return (
    <div ref={popoverRoot} className="relative shrink-0">
      <button
        ref={popoverTrigger} {...popoverTriggerProps}
        aria-label={`${entry.username}さんのメニュー`}
        className="flex size-9 items-center justify-center rounded-full border-2 border-ink/20 bg-white font-bold text-ink-soft"
      >
        …
      </button>
      {popoverOpen && (
        <div
          {...popoverPanelProps}
          role="menu"
          className="absolute top-full right-0 z-40 mt-1 w-36 overflow-hidden rounded-xl border-[3px] border-ink bg-white shadow-[0_4px_0_0_var(--color-ink)]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={disabled}
            onClick={() => {
              closePopover(false)
              onBlock()
            }}
            className="block min-h-11 w-full px-3 text-left text-sm font-bold text-red-700 hover:bg-red-50"
          >
            ブロック
          </button>
        </div>
      )}
    </div>
  )
}

function RankingRow({
  entry,
  cheer,
  onBlock,
  blocking,
}: {
  entry: RankingEntry
  /** フレンドランキングだけ：応援のボタン */
  cheer?: { sentToday: number; limit: number; onSent?: (userId: string, reaction: CheerReaction) => void }
  onBlock: (entry: RankingEntry) => void
  blocking: boolean
}) {
  return (
    <li className={`rounded-xl border-[3px] p-2.5 ${entry.isMe ? 'border-mikan-600 bg-mikan-50' : 'border-ink/15 bg-white'}`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink font-pixel text-lg ${
            RANK_STYLES[entry.rank] ?? 'bg-white'
          }`}
        >
          {entry.rank}
        </span>
        <CharacterAvatar character={entry.character} scale={3} showPet={false} className="h-16 w-12 shrink-0 rounded-lg border-2 border-ink/20" />
        <div className="min-w-0 flex-1">
          <p className="font-bold break-all">
            {entry.username}
            {entry.isMe && <span className="ml-1 text-sm text-mikan-800">（あなた）</span>}
          </p>
          <p className="text-sm text-ink-soft">{entry.title}</p>
          {entry.isSample && <span className="text-xs text-ink-soft">サンプル</span>}
          {/* せまい画面では「…」のぶん名前が細くなるので、歩数は名前の下に出す */}
          <p className="font-pixel text-lg sm:hidden">
            {entry.weeklySteps.toLocaleString('ja-JP')}
            <span className="ml-0.5 text-sm">歩</span>
          </p>
        </div>
        <p className="hidden shrink-0 text-right font-pixel text-lg sm:block">
          {entry.weeklySteps.toLocaleString('ja-JP')}
          <span className="ml-0.5 text-sm">歩</span>
        </p>
        {!entry.isMe && <RowMenu entry={entry} onBlock={() => onBlock(entry)} disabled={blocking} />}
      </div>
      {cheer && !entry.isMe && (
        <div className="mt-2 border-t border-ink/10 pt-2">
          <CheerButtons userId={entry.userId} sentToday={cheer.sentToday} limit={cheer.limit} onSent={cheer.onSent} />
        </div>
      )}
    </li>
  )
}

function MyStatus({ result }: { result: RankingResult }) {
  const { me } = result
  const myEntry = result.entries.find((e) => e.isMe)
  const rank = myEntry?.rank ?? me.referenceRank
  return (
    <Card className="bg-mikan-50">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">あなたの今週の歩数</p>
          <p className="font-pixel text-3xl">
            {me.weeklySteps.toLocaleString('ja-JP')}
            <span className="ml-1 text-lg">歩</span>
          </p>
        </div>
        {me.eligible && rank > 0 && (
          <p className="text-right">
            <span className="block text-sm text-ink-soft">いまの順位</span>
            <span className="font-pixel text-3xl">{rank.toLocaleString('ja-JP')}</span>
            <span className="ml-0.5 text-lg">位</span>
          </p>
        )}
      </div>
      {me.eligible ? (
        <p className="mt-1 font-bold">{ONLINE ? 'ランキングに参加中です（端末のセンサーで数えた推定の歩数）' : '正式ランキングに参加中です'}</p>
      ) : me.excludedReason === 'not_opted_in' ? (
        <p className="mt-1 text-sm">
          愛媛県ランキングに参加していません。<Link to="/mypage" className="font-bold text-seto-700 underline">マイページ</Link>
          で参加できます。
        </p>
      ) : (
        <p className="mt-1 text-sm">
          {me.excludedReason === 'demo_data'
            ? 'テストで追加した歩数を含むため、正式な順位には入りません'
            : '端末のセンサーで数えた歩数は、不正防止の確認ができるまで正式な順位には入りません'}
          （参考：<span className="font-bold">{me.referenceRank.toLocaleString('ja-JP')}位</span>相当）。
        </p>
      )}
    </Card>
  )
}

/**
 * ランキング。embedded のときは、グローバルの画面の中に出す（見出しなし）。
 * refreshKey が変わると読み込み直す（引っぱって更新）。friends・onFriendsChange はグローバルの画面が持つフレンドの情報
 */
export function RankingPage({
  embedded = false,
  refreshKey = 0,
  friends = null,
  onFriendsChange,
  onCheered,
}: {
  embedded?: boolean
  refreshKey?: number
  friends?: FriendsData | null
  onFriendsChange?: (data: FriendsData) => void
  onCheered?: (userId: string, reaction: CheerReaction) => void
}) {
  const [scope, setScope] = useState<RankingScope>('all')
  // はじめは上位 10 人だけ（スマホで縦に長くしない）。「もっと見る」で増やす。タブを変えたら 10 人に戻す
  const [visible, setVisible] = useState(FIRST_ROWS)
  const changeScope = (next: RankingScope) => {
    setScope(next)
    setVisible(FIRST_ROWS)
  }
  const loader = useCallback(() => api.getRanking(scope), [scope])
  const { state, reload, refresh } = useAsyncData(loader)
  // 引っぱって更新：refreshKey が変わったら、表示を残したまま読み込み直す
  const refreshRef = useRef(refresh)
  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])
  useEffect(() => {
    if (refreshKey > 0) void refreshRef.current()
  }, [refreshKey])
  const block = useAction(async (entry: RankingEntry) => {
    const next = await api.blockUser(entry.userId)
    onFriendsChange?.(next)
    await refresh()
  })
  const onBlock = (entry: RankingEntry) => {
    if (confirmBlock(entry.username)) void block.run(entry)
  }
  const limit = friends?.cheerLimit ?? DEFAULT_CHEER_LIMIT
  const sentToday = (userId: string) => friends?.friends.find((f) => f.userId === userId)?.cheersToday ?? 0

  return (
    <div className="max-w-3xl space-y-4">
      {embedded ? (
        <p className="text-sm text-ink-soft">週間歩数で競おう。毎週月曜 0:00（日本時間）に新しい週が始まります。</p>
      ) : (
        <PageTitle lead="週間歩数で競おう。毎週月曜 0:00（日本時間）に新しい週が始まります。">ランキング</PageTitle>
      )}
      <Tabs label="ランキングの種類" tabs={TABS} active={scope} onChange={changeScope} tour="ranking-tab" swipeable>
        <p className="mb-3">{DESCRIPTIONS[scope]}</p>
        {/* タブを切り替えた直後は前のタブのデータが残っているため、選択中のタブのデータが届くまで読み込み中にする */}
        {(state.status === 'loading' || (state.status === 'ready' && state.data.scope !== scope)) && <LoadingCards count={2} />}
        {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
        {state.status === 'ready' && state.data.scope === scope && (
          <div className="space-y-4">
            <MyStatus result={state.data} />
            <Card>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-pixel text-lg">{formatMonthDay(state.data.weekStart)}（月）からの週間歩数</h2>
                {!ONLINE && <Badge tone="gray">サンプル表示</Badge>}
              </div>
              {block.error && (
                <p role="alert" className="mb-2 text-sm font-bold text-red-700">
                  {block.error}
                </p>
              )}
              {state.data.entries.length === 0 ? (
                scope === 'friends' ? (
                  <div>
                    <p className="text-ink-soft">まだフレンドがいません。フレンドIDで友だちを追加しよう！</p>
                    <Link to="/global" className="rpg-button mt-3 w-full bg-seto-400">
                      フレンドを追加する
                    </Link>
                  </div>
                ) : (
                  <p className="text-ink-soft">まだランキングに参加している人がいません。</p>
                )
              ) : (
                <>
                  <ol className="space-y-2">
                    {shownEntries(state.data.entries, visible).map((entry, i, list) => (
                      <Fragment key={entry.userId}>
                        {/* 10 位の外にいる自分を足したときは、間を「…」で区切る */}
                        {i > 0 && entry.rank > list[i - 1].rank + 1 && (
                          <li aria-hidden="true" className="text-center font-bold text-ink-soft">
                            ⋮
                          </li>
                        )}
                        <RankingRow
                          entry={entry}
                          cheer={scope === 'friends' ? { sentToday: sentToday(entry.userId), limit, onSent: onCheered } : undefined}
                          onBlock={onBlock}
                          blocking={block.pending}
                        />
                      </Fragment>
                    ))}
                  </ol>
                  {state.data.entries.length > visible && (
                    <button type="button" className="rpg-button mt-3 w-full bg-white" onClick={() => setVisible((n) => n + MORE_ROWS)}>
                      もっと見る（あと{state.data.entries.length - visible}人）
                    </button>
                  )}
                </>
              )}
              <p className="mt-3 text-xs text-ink-soft">
                {ONLINE
                  ? '端末のセンサーで数えた歩数（推定値）で並べています。テストで追加した歩数は入りません。'
                  : 'いまはAWS未接続のため、表示確認用の架空のサンプルユーザーを表示しています。'}
                位置情報や訪問先はランキングに表示しません。ブロックした人は表示しません。
              </p>
            </Card>
          </div>
        )}
      </Tabs>
    </div>
  )
}
