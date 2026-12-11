// デイリークエスト：毎日 4 つの軽いミッション（「アプリをひらく」＋ その日のランダムな 3 つ）。
// 1 つクリアするごとにみかんポイント 10、4 つ全部でコイン 50。判定と付与はサーバー側で行う
import { useState } from 'react'
import { api, type DailyMissionStatus } from '../../api'
import { CoinIcon, MikanIcon } from '../../components/CoinBadge'
import { Badge, Card, CardTitle, ErrorMessage, LoadingCards, ProgressBar } from '../../components/ui'
import { formatMonthDay } from '../../domain/date'
import { dailyMissionTitle, dailyMissionUnit } from '../../domain/dailyMissions'
import { useAction } from '../../hooks/useAction'
import { useAsyncData } from '../../hooks/useAsyncData'
import { playSound } from '../sound/sound'

const loadBoard = () => api.getDailyMissions()

function MissionRow({
  status,
  reward,
  onClaim,
  claiming,
}: {
  status: DailyMissionStatus
  reward: number
  onClaim: () => void
  claiming: boolean
}) {
  const { mission } = status
  const title = dailyMissionTitle(mission)
  const ready = status.completed && !status.claimed
  const showProgress = mission.kind !== 'login'
  const unit = dailyMissionUnit(mission.kind)
  return (
    <li
      className={`rounded-xl border-[3px] p-3 ${ready ? 'border-mikan-600 bg-mikan-50' : status.claimed ? 'border-leaf-600/40 bg-leaf-50' : 'border-ink/15 bg-white'}`}
      data-tour={mission.kind === 'login' ? 'daily-login' : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 font-bold">
          {status.claimed && <span aria-hidden="true">✓ </span>}
          {title}
        </p>
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold whitespace-nowrap">
          <MikanIcon size={18} />+{reward}
        </span>
      </div>
      {showProgress && (
        <div className="mt-2">
          <div className="mb-1 flex justify-end text-sm">
            <span className="font-bold">
              {Math.min(status.progress, mission.target).toLocaleString('ja-JP')} / {mission.target.toLocaleString('ja-JP')} {unit}
            </span>
          </div>
          <ProgressBar value={status.progress / mission.target} label={`${title}の進み具合`} />
        </div>
      )}
      <div className="mt-2 flex justify-end">
        {status.claimed ? (
          <span className="text-sm font-bold text-leaf-700">受け取り済み</span>
        ) : (
          <button
            type="button"
            onClick={onClaim}
            disabled={!ready || claiming}
            className="rpg-button min-h-11 bg-mikan-500 px-3 text-base text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:bg-gray-200 disabled:text-ink-soft disabled:[text-shadow:none]"
          >
            {ready ? '受け取る' : '未達成'}
          </button>
        )}
      </div>
    </li>
  )
}

export function DailyMissions() {
  const { state, reload, update } = useAsyncData(loadBoard)
  // 全部クリアでもらったコイン（知らせを出す）
  const [completeCoins, setCompleteCoins] = useState(0)
  const claim = useAction(async (missionId: string) => {
    const result = await api.claimDailyMission(missionId)
    update(() => result.board)
    playSound(result.coinReward > 0 ? 'fanfare' : 'coin')
    if (result.coinReward > 0) setCompleteCoins(result.coinReward)
  })

  if (state.status === 'loading') return <LoadingCards count={2} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />

  const board = state.data
  const cleared = board.missions.filter((m) => m.claimed).length
  const total = board.missions.length
  const allClear = total > 0 && cleared === total
  return (
    <Card tour="daily-missions">
      <CardTitle aside={<Badge tone={allClear ? 'leaf' : 'mikan'}>{`${cleared} / ${total} クリア`}</Badge>}>デイリークエスト</CardTitle>
      <p className="mb-3 text-sm text-ink-soft">
        毎日 {total} つの軽いミッション。1 つクリアするごとにみかんポイント {board.rewardMikanPoints}、全部クリアするとコイン{' '}
        {board.allClearCoins} 枚もらえます。
      </p>

      {/* 全部クリアのごほうび */}
      <div
        className={`mb-3 flex items-center gap-3 rounded-xl border-[3px] p-3 ${board.allClearClaimed ? 'border-leaf-600/40 bg-leaf-50' : 'border-dashed border-mikan-600/60 bg-white'}`}
      >
        <CoinIcon size={28} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">全部クリアで {board.allClearCoins} コイン</p>
          <ProgressBar value={total > 0 ? cleared / total : 0} label="デイリークエストの全部クリアまで" />
        </div>
        {board.allClearClaimed && <span className="shrink-0 text-sm font-bold text-leaf-700">受け取り済み</span>}
      </div>

      {claim.error && (
        <p role="alert" className="mb-2 text-sm font-bold text-red-700">
          {claim.error}
        </p>
      )}
      {completeCoins > 0 && (
        <p role="status" className="mb-2 rounded-xl bg-mikan-100 px-3 py-2 font-bold text-mikan-800">
          コンプリート！ コイン {completeCoins} 枚をもらいました。
        </p>
      )}
      <ul className="space-y-2">
        {board.missions.map((status) => (
          <MissionRow
            key={status.mission.missionId}
            status={status}
            reward={board.rewardMikanPoints}
            onClaim={() => void claim.run(status.mission.missionId)}
            claiming={claim.pending}
          />
        ))}
      </ul>
      <p className="mt-2 text-right text-xs text-ink-soft">{formatMonthDay(board.resetsOn)} 0:00 に新しいミッションになります</p>
    </Card>
  )
}
