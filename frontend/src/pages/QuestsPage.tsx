import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api'
import { checkAiQuestApi } from '../api/aiQuestClient'
import { Tabs } from '../components/Tabs'
import { ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { toJstDateKey } from '../domain/date'
import { AiQuestPlanner } from '../features/quests/AiQuestPlanner'
import { CommonQuests } from '../features/quests/CommonQuests'
import { DailyMissions } from '../features/quests/DailyMissions'
import { MainQuests } from '../features/quests/MainQuests'
import { QuestPlanner } from '../features/quests/QuestPlanner'
import { RecommendedQuestCard } from '../features/quests/RecommendedQuestCard'
import { MissionCard } from '../features/steps/MissionCard'
import { useAsyncData } from '../hooks/useAsyncData'

// 2026-12-11：「おすすめ」→「通常クエスト」（デイリー・メイン）、「みんなのクエスト」→「グローバルクエスト」
const TABS = [
  { id: 'normal', label: '通常クエスト' },
  { id: 'global', label: 'グローバルクエスト' },
  { id: 'ai', label: 'AIクエスト' },
] as const
type TabId = (typeof TABS)[number]['id']
// 以前の ?tab=common・?tab=quests はグローバルクエスト、?tab=pick は通常クエスト
const toTab = (value: string | null): TabId =>
  value === 'ai' ? 'ai' : value === 'global' || value === 'common' || value === 'quests' ? 'global' : 'normal'

const NORMAL_VIEWS = [
  { id: 'daily', label: 'デイリークエスト' },
  { id: 'main', label: 'メインクエスト' },
] as const
type NormalView = (typeof NORMAL_VIEWS)[number]['id']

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
  return (
    <div className="space-y-4">
      {aiAvailable ? <AiQuestPlanner /> : <QuestPlanner />}
      <SuggestionCards />
    </div>
  )
}

/** 今週の健康ミッション（目標の提案）と、AIおすすめクエスト（以前は「おすすめ」のタブにあった） */
function SuggestionCards() {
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

/** 通常クエスト：デイリークエスト（毎日 4 つ）とメインクエスト（第1章〜第6章） */
function NormalTab({ view, onChange }: { view: NormalView; onChange: (view: NormalView) => void }) {
  return (
    <Tabs label="通常クエストの切り替え" tabs={NORMAL_VIEWS} active={view} onChange={onChange} tour="normal-tab">
      {view === 'daily' ? <DailyMissions /> : <MainQuests />}
    </Tabs>
  )
}

/** クエスト：通常クエスト（デイリー・メイン）、みんな共通のグローバルクエスト、AI が提案する散策クエスト */
export function QuestsPage() {
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('tab'))
  const view: NormalView = params.get('view') === 'main' ? 'main' : 'daily'
  return (
    <div className="space-y-4">
      <Link to="/adventure" className="inline-block font-bold text-seto-700 underline">
        ← 冒険の地図へもどる
      </Link>
      <PageTitle lead="毎日のデイリークエストと、第1章〜第6章のメインクエスト、みんなで同じ目標をめざすグローバルクエスト、AIがあなたに合わせて作る散策クエストがあります。">
        クエスト
      </PageTitle>
      <Tabs
        label="クエストの切り替え"
        tabs={TABS}
        active={tab}
        onChange={(id) => setParams(id === 'normal' ? {} : { tab: id }, { replace: true })}
        tour="quests-tab"
      >
        {tab === 'normal' ? (
          <NormalTab view={view} onChange={(next) => setParams(next === 'daily' ? {} : { view: next }, { replace: true })} />
        ) : tab === 'global' ? (
          <CommonQuests />
        ) : (
          <AiQuestTab />
        )}
      </Tabs>
      <p className="text-xs text-ink-soft">歩きスマホはやめましょう。体調に合わせて、無理のない範囲で歩きましょう。</p>
    </div>
  )
}
