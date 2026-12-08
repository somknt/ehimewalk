import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api'
import { NAV_ICONS } from '../components/icons'
import { PixelArt } from '../components/PixelArt'
import { Tabs } from '../components/Tabs'
import { PageTitle } from '../components/ui'
import { useAsyncData } from '../hooks/useAsyncData'
import { FriendsPage } from './FriendsPage'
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

/** 上のまとめ：今週の自分の歩数・全ユーザーでの順位・フレンドの数（読めなければ出さない） */
function GlobalSummary() {
  const loader = useCallback(async () => {
    const [ranking, friends] = await Promise.all([api.getRanking('all'), api.getFriends()])
    return { ranking, friendCount: friends.friends.length, requestCount: friends.incoming.length }
  }, [])
  const { state } = useAsyncData(loader)
  if (state.status !== 'ready') return null
  const { ranking, friendCount, requestCount } = state.data
  const me = ranking.entries.find((e) => e.isMe)
  const rank = me ? `${me.rank}位` : ranking.me.referenceRank > 0 ? `${ranking.me.referenceRank}位相当` : '—'
  const items = [
    { label: '今週の歩数', value: `${ranking.me.weeklySteps.toLocaleString('ja-JP')}歩` },
    { label: '全ユーザーで', value: rank },
    { label: 'フレンド', value: `${friendCount}人`, note: requestCount > 0 ? `申請 ${requestCount}件` : undefined },
  ]
  return (
    <dl className="grid grid-cols-3 gap-2" aria-label="今週のまとめ">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border-[3px] border-ink bg-white px-2 py-2 text-center shadow-[0_3px_0_0_var(--color-ink)]">
          <dt className="text-xs text-ink-soft">{item.label}</dt>
          <dd className="font-pixel text-base leading-tight break-all min-[400px]:text-lg">{item.value}</dd>
          {item.note && <dd className="text-[0.65rem] font-bold text-mikan-800">{item.note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/** グローバル：フレンドとランキングをまとめた画面（下のメニューの地球） */
export function GlobalPage() {
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('tab'))
  return (
    <div className="max-w-3xl space-y-4">
      <PageTitle lead="フレンドとつながって応援し合ったり、週間歩数のランキングで競ったりできます。">
        <span className="inline-flex items-center gap-2">
          <PixelArt width={8} height={8} layers={[NAV_ICONS.globe]} className="text-seto-600" style={{ width: 28, height: 28 }} />
          グローバル
        </span>
      </PageTitle>
      <GlobalSummary />
      <Tabs
        label="グローバルの切り替え"
        tabs={TABS}
        active={tab}
        onChange={(id) => setParams(id === 'friends' ? {} : { tab: id }, { replace: true })}
        tour="global-tab"
      >
        {tab === 'friends' ? <FriendsPage embedded /> : <RankingPage embedded />}
      </Tabs>
    </div>
  )
}
