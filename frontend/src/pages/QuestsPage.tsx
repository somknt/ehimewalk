import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api'
import { checkAiQuestApi } from '../api/aiQuestClient'
import { Tabs } from '../components/Tabs'
import { ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { toJstDateKey } from '../domain/date'
import { AiQuestPlanner } from '../features/quests/AiQuestPlanner'
import { CommonQuests } from '../features/quests/CommonQuests'
import { QuestPlanner } from '../features/quests/QuestPlanner'
import { RecommendedQuestCard } from '../features/quests/RecommendedQuestCard'
import { MissionCard } from '../features/steps/MissionCard'
import { useAsyncData } from '../hooks/useAsyncData'

const TABS = [
  { id: 'pick', label: 'おすすめ' },
  { id: 'common', label: 'みんなのクエスト' },
  { id: 'ai', label: 'AIクエスト' },
] as const
type TabId = (typeof TABS)[number]['id']
// 以前の ?tab=quests はみんなのクエスト
const toTab = (value: string | null): TabId => (value === 'ai' ? 'ai' : value === 'common' || value === 'quests' ? 'common' : 'pick')

/** AI の API（backend）が使える環境では Bedrock 経由の提案、使えない環境では従来のブラウザ内の提案 */
function AiQuestTab() {
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    let ignore = false
    void checkAiQuestApi().then((available) => {
      if (!ignore) setAiAvailable(available)
    })
    return () => {
      ignore = true
    }
  }, [])
  if (aiAvailable === null) return <LoadingCards count={1} />
  return aiAvailable ? <AiQuestPlanner /> : <QuestPlanner />
}

/** おすすめ：今週の健康ミッション（目標の提案）と、AIおすすめクエスト（以前はホームの 2 ページ目にあった） */
function PickTab() {
  const loader = useCallback(async () => {
    const today = toJstDateKey()
    const [mission, quest, records, visits] = await Promise.all([
      api.getWeeklyMission(),
      api.getRecommendedQuest(),
      api.getStepRecords(today, today),
      api.getVisits(),
    ])
    return { mission, quest, todaySteps: records[0]?.steps ?? 0, visitedSpotIds: visits.map((v) => v.spotId) }
  }, [])
  const { state, reload } = useAsyncData(loader)
  if (state.status === 'loading') return <LoadingCards count={2} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />
  const { mission, quest, todaySteps, visitedSpotIds } = state.data
  return (
    <div className="grid gap-4 md:grid-cols-2 md:items-start">
      {/* 目標を変えたら、提案を読み直す */}
      <MissionCard mission={mission} onAccepted={reload} />
      <RecommendedQuestCard quest={quest} todaySteps={todaySteps} visitedSpotIds={visitedSpotIds} />
    </div>
  )
}

/** クエスト：おすすめ（健康ミッション・AIおすすめ）、みんな共通のクエスト、AI が提案する散策クエスト */
export function QuestsPage() {
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('tab'))
  return (
    <div className="space-y-4">
      <Link to="/adventure" className="inline-block font-bold text-seto-700 underline">
        ← 冒険の地図へもどる
      </Link>
      <PageTitle lead="今週の目標とおすすめ、みんなで同じ目標をめざすクエスト、AIがあなたに合わせて作る散策クエストがあります。">
        クエスト
      </PageTitle>
      <Tabs
        label="クエストの切り替え"
        tabs={TABS}
        active={tab}
        onChange={(id) => setParams(id === 'pick' ? {} : { tab: id }, { replace: true })}
        tour="quests-tab"
      >
        {tab === 'pick' ? <PickTab /> : tab === 'common' ? <CommonQuests /> : <AiQuestTab />}
      </Tabs>
      <p className="text-xs text-ink-soft">歩きスマホはやめましょう。体調に合わせて、無理のない範囲で歩きましょう。</p>
    </div>
  )
}
