import { Link } from 'react-router'
import type { QuestSuggestion } from '../../api'
import { Badge, Card, CardTitle, ProgressBar } from '../../components/ui'
import { getItem } from '../../data/items'
import { getSpot } from '../../data/spots'
import { spotRewardLabel } from '../../domain/spotTiers'
import { questSpotLink } from './links'

/** クエストの進行状況（今日の歩数と、クエストの目安歩数の比較） */
function QuestProgress({
  quest,
  todaySteps,
  visitedSpotIds,
}: {
  quest: QuestSuggestion
  todaySteps: number
  visitedSpotIds: readonly string[]
}) {
  const target = quest.estimate?.steps ?? null
  return (
    <div className="mt-3 rounded-xl border-2 border-ink/20 bg-white p-3">
      <p className="font-bold">進行状況</p>
      {target ? (
        <>
          <div className="mt-1 mb-1 flex justify-between text-sm">
            <span>今日の歩数／クエストの目安</span>
            <span className="font-bold">
              {todaySteps.toLocaleString('ja-JP')} / {target.toLocaleString('ja-JP')} 歩
            </span>
          </div>
          <ProgressBar value={todaySteps / target} label="クエストの目安歩数に対する今日の歩数" />
        </>
      ) : (
        <p className="mt-1 text-sm">今日の歩数：{todaySteps.toLocaleString('ja-JP')} 歩</p>
      )}
      <p className="mt-2 text-sm">
        スポットの訪問：{quest.spots.filter((spot) => visitedSpotIds.includes(spot.spotId)).length} / {quest.spots.length} か所
      </p>
    </div>
  )
}

export function RecommendedQuestCard({
  quest,
  todaySteps,
  visitedSpotIds = [],
  aiPending = false,
}: {
  quest: QuestSuggestion
  todaySteps?: number
  /** 訪問済みのスポット（進行状況の表示に使う） */
  visitedSpotIds?: readonly string[]
  /** AI が提案を作っている途中（いまは規則の提案を出している） */
  aiPending?: boolean
}) {
  const { estimate } = quest
  // AI の提案（Bedrock）は、スポットから AI 経由の訪問として記録できる
  const fromAi = quest.generatedBy === 'bedrock'
  return (
    <Card className="bg-seto-50">
      <CardTitle
        aside={
          aiPending ? (
            <Badge tone="gray">AIが作成中…</Badge>
          ) : quest.generatedBy === 'mock' ? (
            <Badge tone="gray">
              モック<span className="sr-only">（Bedrock 未接続の仮の提案です）</span>
            </Badge>
          ) : (
            <Badge tone="seto">Bedrock</Badge>
          )
        }
      >
        AIおすすめクエスト
      </CardTitle>
      {quest.generatedBy === 'mock' && !aiPending && (
        <p className="-mt-2 mb-2 text-xs text-ink-soft">AI未接続のため、登録スポットから仮の提案を表示しています。</p>
      )}

      <p className="font-pixel text-xl text-seto-700">{quest.title}</p>
      <p className="mt-1 text-sm text-ink-soft">{quest.reason}</p>

      <ol className="mt-3 space-y-2">
        {quest.spots.map((spot, index) => {
          const body = (
            <>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mikan-500 font-pixel text-white">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-bold">
                  {spot.name}
                  <span className="ml-2 text-sm font-normal text-ink-soft">{spot.municipality}</span>
                </p>
                <p className="text-sm text-mikan-800">{spotRewardLabel(getSpot(spot.spotId)?.tier ?? 'large', getItem(spot.rewardItemId))}</p>
              </div>
            </>
          )
          return (
            <li key={spot.spotId}>
              {fromAi ? (
                <Link
                  to={questSpotLink(quest.questId, spot.spotId)}
                  state={{ back: { to: '/adventure/quests?tab=ai', label: 'AIクエストへもどる' } }}
                  className="flex items-center gap-3 rounded-xl border-2 border-ink/20 bg-white p-2.5 hover:border-ink"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border-2 border-ink/20 bg-white p-2.5">{body}</div>
              )}
            </li>
          )
        })}
      </ol>

      {estimate ? (
        <div className="mt-3 rounded-xl border-2 border-dashed border-seto-600 bg-white p-3">
          <p className="font-bold">
            約{(estimate.distanceM / 1000).toFixed(1)}km・約{estimate.steps.toLocaleString('ja-JP')}歩・約{estimate.minutes}分
          </p>
          {estimate.basis === 'straight_line' && (
            <p className="mt-1 text-xs text-ink-soft">
              スポット間の直線距離から出した目安です。実際の道のり・所要時間とは異なります（経路検索は今後対応）。
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">スポット周辺を散策するクエストです。歩数の目安はまだ計算していません。</p>
      )}

      {todaySteps !== undefined && <QuestProgress quest={quest} todaySteps={todaySteps} visitedSpotIds={visitedSpotIds} />}

      <Link to="/adventure" className="rpg-button mt-4 w-full bg-seto-400 text-ink">
        冒険画面でスポットを見る
      </Link>
    </Card>
  )
}
