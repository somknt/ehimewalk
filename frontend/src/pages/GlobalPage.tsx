import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api, type FriendsData, type RankingResult } from '../api'
import { NAV_ICONS } from '../components/icons'
import { PixelArt } from '../components/PixelArt'
import { PullToRefresh } from '../components/PullToRefresh'
import { Tabs } from '../components/Tabs'
import { ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { badgeFromFriends, setSocialBadge } from '../features/friends/socialBadge'
import { useAsyncData } from '../hooks/useAsyncData'
import { FriendsPage, type GlobalSummaryData } from './FriendsPage'
import { RankingPage } from './RankingPage'

/** タブの名前の左に、前の下のメニューと同じアイコン */
function TabLabel({ icon, children }: { icon: 'friends' | 'ranking'; children: string }) {
  return (
    <span className="inline-flex items-center justify-center gap-1.5">
      <PixelArt width={8} height={8} layers={[NAV_ICONS[icon]]} className="shrink-0" style={{ width: 20, height: 20 }} />
      {children}
    </span>
  )
}

const TABS = [
  { id: 'friends', label: <TabLabel icon="friends">フレンド</TabLabel> },
  { id: 'ranking', label: <TabLabel icon="ranking">ランキング</TabLabel> },
] as const
type TabId = (typeof TABS)[number]['id']
const toTab = (value: string | null): TabId => (value === 'ranking' ? 'ranking' : 'friends')

interface GlobalData {
  friends: FriendsData
  /** 全ユーザーのランキング（上のまとめ用。読めなければ null） */
  ranking: RankingResult | null
}

/** フレンドとまとめ用のランキングを一緒に読む（まとめとフレンドの一覧が、いつも同じデータになるように） */
const loadGlobal = async (): Promise<GlobalData> => {
  const [friends, ranking] = await Promise.all([api.getFriends(), api.getRanking('all').catch(() => null)])
  return { friends, ranking }
}

function toSummary(ranking: RankingResult | null): GlobalSummaryData | null {
  if (!ranking) return null
  const me = ranking.entries.find((e) => e.isMe)
  const rank = me?.rank ?? ranking.me.referenceRank
  const rankLabel = rank > 0 ? `${rank.toLocaleString('ja-JP')}位${me || ranking.me.eligible ? '' : '相当'}` : '—'
  return { weeklySteps: ranking.me.weeklySteps, rankLabel }
}

/** 応援を送ったら、今日の回数とこれまでの回数を 1 増やす（読み込み直さない） */
function addCheer(data: FriendsData, userId: string): FriendsData {
  return {
    ...data,
    friends: data.friends.map((f) =>
      f.userId === userId ? { ...f, cheersToday: (f.cheersToday ?? 0) + 1, cheersSent: f.cheersSent + 1 } : f,
    ),
  }
}

/** グローバル：フレンドとランキングをまとめた画面（下のメニューの地球） */
export function GlobalPage() {
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('tab'))
  const { state, reload, refresh, update } = useAsyncData(loadGlobal)
  const [rankingKey, setRankingKey] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  // 読み込んだフレンドの情報で、下のメニューのしるしを合わせる
  const friendsData = state.status === 'ready' ? state.data.friends : null
  useEffect(() => {
    if (friendsData) setSocialBadge(badgeFromFriends(friendsData))
  }, [friendsData])

  // フレンドの情報が変わったら（承認・ブロックなど）、まとめの順位も裏で読み直す（ブロックで順位が変わるため）
  const setFriends = useCallback(
    (friends: FriendsData) => {
      update((data) => ({ ...data, friends }))
      void api
        .getRanking('all')
        .then((ranking) => update((data) => ({ ...data, ranking })))
        .catch(() => undefined)
    },
    [update],
  )
  const onCheered = useCallback((userId: string) => update((data) => ({ ...data, friends: addCheer(data.friends, userId) })), [update])
  // 届いた応援を見たら、データの「まだ見ていない数」も 0 にする（しるしが上の effect で戻らないように）
  const onCheersSeen = useCallback(() => update((data) => ({ ...data, friends: { ...data.friends, unseenCheers: 0 } })), [update])
  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    setRankingKey((key) => key + 1)
    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }, [refresh])

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-start justify-between gap-2">
        <PageTitle lead="フレンドとつながって応援し合ったり、週間歩数のランキングで競ったりできます。画面の一番上で下に引っぱると、最新の情報に更新できます。">
          <span className="inline-flex items-center gap-2">
            <PixelArt width={8} height={8} layers={[NAV_ICONS.globe]} className="text-seto-600" style={{ width: 28, height: 28 }} />
            グローバル
          </span>
        </PageTitle>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={refreshing}
          aria-label="最新の情報に更新する"
          className="rpg-button min-h-10 shrink-0 bg-white px-3 text-sm disabled:opacity-60"
        >
          <span aria-hidden="true" className={`mr-1 inline-block ${refreshing ? 'animate-spin' : ''}`}>
            ↻
          </span>
          更新
        </button>
      </div>
      <PullToRefresh onRefresh={onRefresh}>
        <Tabs
          label="グローバルの切り替え"
          tabs={TABS}
          active={tab}
          onChange={(id) => setParams(id === 'friends' ? {} : { tab: id }, { replace: true })}
          tour="global-tab"
          swipeable
        >
          {tab === 'friends' ? (
            <>
              {state.status === 'loading' && <LoadingCards count={3} />}
              {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
              {state.status === 'ready' && (
                <FriendsPage data={state.data.friends} summary={toSummary(state.data.ranking)} onChange={setFriends} onCheered={onCheered} onCheersSeen={onCheersSeen} />
              )}
            </>
          ) : (
            <RankingPage embedded refreshKey={rankingKey} friends={friendsData} onFriendsChange={setFriends} onCheered={onCheered} />
          )}
        </Tabs>
      </PullToRefresh>
    </div>
  )
}
