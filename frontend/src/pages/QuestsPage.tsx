import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { checkAiQuestApi } from '../api/aiQuestClient'
import { Tabs } from '../components/Tabs'
import { LoadingCards, PageTitle } from '../components/ui'
import { AiQuestPlanner } from '../features/quests/AiQuestPlanner'
import { CommonQuests } from '../features/quests/CommonQuests'
import { QuestPlanner } from '../features/quests/QuestPlanner'

const TABS = [
  { id: 'quests', label: 'みんなのクエスト' },
  { id: 'ai', label: 'AIクエスト' },
] as const
type TabId = (typeof TABS)[number]['id']
const toTab = (value: string | null): TabId => (value === 'ai' ? 'ai' : 'quests')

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

/** クエスト：みんな共通のクエストと、AI が提案する散策クエスト */
export function QuestsPage() {
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('tab'))
  return (
    <div className="space-y-4">
      <PageTitle lead="みんなで同じ目標をめざすクエストと、AIがあなたに合わせて作る散策クエストがあります。">クエスト</PageTitle>
      <Tabs
        label="クエストの切り替え"
        tabs={TABS}
        active={tab}
        onChange={(id) => setParams(id === 'quests' ? {} : { tab: id }, { replace: true })}
        tour="quests-tab"
      >
        {tab === 'quests' ? <CommonQuests /> : <AiQuestTab />}
      </Tabs>
      <p className="text-xs text-ink-soft">歩きスマホはやめましょう。体調に合わせて、無理のない範囲で歩きましょう。</p>
    </div>
  )
}
