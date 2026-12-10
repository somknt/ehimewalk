import { useState } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, LoadingCards } from '../components/ui'
import { activityBasisLabel } from '../domain/health'
import { useTodayActivity } from '../features/health/useTodayActivity'
import { AndroidHealthChip, DemoStepsBar, IphoneStepsChip, LoginBonusChip, PedometerChip } from '../features/home/HomeControls'
import { ClockIcon, FlameIcon, GraphIcon, MikanLinkButton, MikanStat, PinIcon } from '../features/steps/MikanButton'
import { MikanMeter } from '../features/steps/MikanMeter'
import { useHomeData } from '../hooks/useHomeData'
import { useSession } from '../session/sessionContext'

/** 分の表示（1 分に満たなければ「1分未満」） */
const formatMinutes = (minutes: number) => (minutes > 0 && minutes < 1 ? '1分未満' : `${Math.round(minutes).toLocaleString('ja-JP')}分`)

/** 今日の消費カロリー・移動距離・時間（センサーで測った時間と、からだの情報を使う） */
function TodayActivity({ steps, goal }: { steps: number; goal: number }) {
  const a = useTodayActivity(steps)
  // センサーで歩いた時間を測れていれば「歩いた時間」、測れていなければ歩数からの目安
  const measured = a.speedKmh !== null
  return (
    <>
      <section aria-label="今日の記録（目安）" className="grid grid-cols-3 gap-1">
        <MikanStat icon={<FlameIcon />} label="消費カロリー" value={Math.round(a.kcal).toLocaleString('ja-JP')} unit="kcal" />
        <MikanStat icon={<PinIcon />} label="移動距離" value={a.distanceKm.toFixed(a.distanceKm < 0.1 && a.distanceKm > 0 ? 2 : 1)} unit="km" />
        <MikanStat
          icon={<ClockIcon />}
          label={measured ? '歩いた時間' : '時間（目安）'}
          value={a.minutes > 0 && a.minutes < 1 ? '<1' : Math.round(a.minutes).toLocaleString('ja-JP')}
          unit="分"
        />
      </section>
      <p className="-mt-1 text-center text-[10px] leading-tight text-ink-soft">
        {activityBasisLabel(a)}
        {measured ? `・センサーで${formatMinutes(a.measuredMinutes)}計測` : '・時間は時速4kmで計算'}（
        <Link to="/mypage?tab=goal#body" className="underline">
          変更
        </Link>
        ）・目標 {goal.toLocaleString('ja-JP')} 歩
      </p>
    </>
  )
}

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
        <IphoneStepsChip onImported={() => void refresh()} />
        <AndroidHealthChip onGranted={() => void refresh()} />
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

      <TodayActivity steps={todaySteps} goal={profile.dailyGoal} />

      <MikanLinkButton to="/steps" tour="home-graph">
        <GraphIcon />
        グラフを見る（7日間・月別）
      </MikanLinkButton>

      <DemoStepsBar onStepsChanged={() => void refresh()} />
    </div>
  )
}
