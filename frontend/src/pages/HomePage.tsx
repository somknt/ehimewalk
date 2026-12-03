import { useState } from 'react'
import { Badge, ErrorMessage, LoadingCards } from '../components/ui'
import { ESTIMATE_ASSUMPTION_LABEL, estimateCaloriesKcal, estimateDistanceKm, WALKING_SPEED_KMH } from '../domain/health'
import type { StepSource } from '../domain/types'
import { DemoToolsCard } from '../features/demo/DemoToolsCard'
import { StepCounterCard } from '../features/pedometer/StepCounterCard'
import { LoginBonusCard } from '../features/points/LoginBonusCard'
import { PointsCard } from '../features/points/PointsCard'
import { GraphIcon, MikanLinkButton, MikanStat } from '../features/steps/MikanButton'
import { MikanMeter } from '../features/steps/MikanMeter'
import { useHomeData } from '../hooks/useHomeData'

const SOURCE_LABELS: Record<StepSource, string> = {
  device_motion: 'この端末のセンサー',
  demo: 'デモデータ',
  healthkit: 'ヘルスケア',
  health_connect: 'ヘルスコネクト',
}

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/**
 * ホーム：みかんのメーター（今日の歩数と達成率）と、その下のみかんのボタン（グラフ・距離・カロリー・時間）。
 * キャラクターはマイページ、おすすめクエストと健康ミッションはクエストの画面にある
 */
export function HomePage() {
  const { state, reload, refresh } = useHomeData()
  const [refreshing, setRefreshing] = useState(false)

  if (state.status === 'loading') return <LoadingCards count={3} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />

  const { profile, todaySteps, todayDemoAddedSteps, balance, lastSync } = state.data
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
    <div className="space-y-4">
      <h1 className="sr-only">ホーム</h1>
      {/* 幅 768px 以上では 2 列に並べる */}
      <div className="grid gap-4 md:grid-cols-2 md:items-start lg:gap-6">
        <section
          aria-label="今日の歩数"
          data-tour="today-steps"
          className="rpg-card overflow-hidden bg-gradient-to-b from-mikan-100 via-mikan-50 to-cream p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-pixel text-lg">今日の歩数</h2>
            <Badge tone={lastSync.source === 'demo' ? 'gray' : 'seto'}>{SOURCE_LABELS[lastSync.source]}</Badge>
          </div>
          <div className="mt-2">
            <MikanMeter steps={todaySteps} goal={profile.dailyGoal} demoAddedSteps={todayDemoAddedSteps} />
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1">
            <MikanLinkButton to="/steps" label="グラフ" sub="7日・月別" tour="home-graph">
              <GraphIcon />
            </MikanLinkButton>
            <MikanStat value={distanceKm.toFixed(1)} unit="km" label="移動距離" />
            <MikanStat value={Math.round(estimateCaloriesKcal(todaySteps)).toLocaleString('ja-JP')} unit="kcal" label="消費カロリー" />
            <MikanStat value={minutes.toLocaleString('ja-JP')} unit="分" label="歩いた時間" />
          </div>
          <p className="mt-3 text-xs text-ink-soft">
            距離・カロリー・時間は{ESTIMATE_ASSUMPTION_LABEL}です。最終同期 {formatTime(lastSync.syncedAt)}
            {lastSync.source === 'demo' && '・デモデータは正式ランキングに反映されません'}
            {lastSync.source === 'device_motion' && '・センサーで数えた推定の歩数です（アプリを開いて計測している間だけ数えます）'}
          </p>
          <button
            type="button"
            onClick={() => void updateSteps()}
            disabled={refreshing}
            className="rpg-button mt-3 w-full bg-white disabled:opacity-60"
          >
            {refreshing ? '歩数を更新しています…' : '歩数を更新する'}
          </button>
        </section>

        <div className="space-y-4">
          <StepCounterCard onSynced={() => void refresh()} />
          <PointsCard balance={balance} awardedNow={lastSync.awardedPoints} />
          <LoginBonusCard />
          <DemoToolsCard onStepsChanged={() => void refresh()} />
        </div>
      </div>
    </div>
  )
}
