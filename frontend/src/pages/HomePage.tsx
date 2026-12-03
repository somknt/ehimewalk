import { useState } from 'react'
import { ErrorMessage, LoadingCards } from '../components/ui'
import { estimateCaloriesKcal, estimateDistanceKm, WALKING_SPEED_KMH } from '../domain/health'
import { DemoStepsBar, LoginBonusChip, PedometerChip } from '../features/home/HomeControls'
import { ClockIcon, FlameIcon, GraphIcon, MikanLinkButton, MikanStat, PinIcon } from '../features/steps/MikanButton'
import { MikanMeter } from '../features/steps/MikanMeter'
import { useHomeData } from '../hooks/useHomeData'
import { useSession } from '../session/sessionContext'

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/**
 * ホーム（スクロールしない）：みかんのメーター（今日の歩数・達成率・自分のキャラクター）と、
 * その下の消費カロリー・移動距離・時間、グラフへのボタン。
 * 所持コインはヘッダー、デモ操作のコインの追加などはマイページ、健康ミッションとおすすめクエストはクエストの画面にある
 */
export function HomePage() {
  const { state, reload, refresh } = useHomeData()
  const { session } = useSession()
  const [refreshing, setRefreshing] = useState(false)

  if (state.status === 'loading') return <LoadingCards count={2} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />

  const { profile, todaySteps, todayDemoAddedSteps, lastSync } = state.data
  const distanceKm = estimateDistanceKm(todaySteps)
  const minutes = Math.round((distanceKm / WALKING_SPEED_KMH) * 60)

  const updateSteps = async () => {
    setRefreshing(true)
    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-md flex-col gap-2 [@media(max-height:700px)]:gap-1">
      <h1 className="sr-only">ホーム</h1>

      {/* 上の 1 行：計測の状態・ログインボーナス・歩数の更新 */}
      <div className="flex flex-wrap items-center gap-1.5">
        <PedometerChip onSynced={() => void refresh()} />
        <LoginBonusChip />
        <button
          type="button"
          onClick={() => void updateSteps()}
          disabled={refreshing}
          className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-full border-2 border-ink bg-white px-2.5 text-xs font-bold shadow-[0_2px_0_0_var(--color-ink)] disabled:opacity-60"
          title={`最終同期 ${formatTime(lastSync.syncedAt)}`}
        >
          <span aria-hidden="true" className={refreshing ? 'motion-safe:animate-spin' : ''}>
            ↻
          </span>
          {refreshing ? '更新中…' : `更新 ${formatTime(lastSync.syncedAt)}`}
        </button>
      </div>

      {/* みかんのメーター（残りの高さいっぱい） */}
      <section aria-label="今日の歩数" data-tour="today-steps" className="min-h-[8rem] flex-1">
        <MikanMeter steps={todaySteps} goal={profile.dailyGoal} character={session.character} demoAddedSteps={todayDemoAddedSteps} />
      </section>

      <section aria-label="今日の記録（推定）" className="grid grid-cols-3 gap-1">
        <MikanStat icon={<FlameIcon />} label="消費カロリー" value={Math.round(estimateCaloriesKcal(todaySteps)).toLocaleString('ja-JP')} unit="kcal" />
        <MikanStat icon={<PinIcon />} label="移動距離" value={distanceKm.toFixed(1)} unit="km" />
        <MikanStat icon={<ClockIcon />} label="時間" value={minutes.toLocaleString('ja-JP')} unit="分" />
      </section>
      <p className="-mt-1 text-center text-[10px] text-ink-soft">
        歩数からの推定（歩幅0.7m・体重60kg・時速4km）。目標 {profile.dailyGoal.toLocaleString('ja-JP')} 歩
      </p>

      <MikanLinkButton to="/steps" tour="home-graph">
        <GraphIcon />
        グラフを見る（7日間・月別）
      </MikanLinkButton>

      <DemoStepsBar onStepsChanged={() => void refresh()} />
    </div>
  )
}
