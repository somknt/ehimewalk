import { useEffect } from 'react'
import { balanceStore } from '../hooks/useBalance'
import { refreshAllScreens } from '../hooks/refreshBus'
import { demoPanelPath, testTools } from '../features/admin/testMode'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { api } from '../api'
import { refreshSocialBadge } from '../features/friends/socialBadge'
import { PedometerController } from '../features/pedometer/PedometerController'
import { SoundToggleButton } from '../features/sound/SoundControls'
import { TourGuide } from '../features/tour/TourGuide'
import { useTour } from '../features/tour/tourStore'
import { useSession } from '../session/sessionContext'
import { BottomNav } from './BottomNav'
import { PullToRefresh } from './PullToRefresh'
import { CoinBadge, MikanPointBadge } from './CoinBadge'
import { SideNav } from './SideNav'

/** 画面を切り替えたら先頭から表示する（前の画面のスクロール位置が残らないようにする） */
function useScrollToTopOnNavigate() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
}

/** 下のメニューのしるし（申請・応援）を、アプリを開いたときと、ほかのアプリから戻ってきたときに確かめる */
function useSocialBadgeRefresh(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    void refreshSocialBadge()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshSocialBadge()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [enabled])
}

/** 引っぱって更新：いま出ている画面のデータ・ヘッダーの残高・下のメニューのしるしを読み直す */
const refreshEverything = () => Promise.allSettled([refreshAllScreens(), balanceStore.refresh(), refreshSocialBadge()])

/**
 * 画面幅ごとのレイアウト
 * - スマートフォン（〜767px）：1 列、下部ナビ
 * - タブレット（768〜1023px）：内容を少し広げる、下部ナビ
 * - パソコン（1024px〜）：左側メニュー + 広い内容エリア
 */
export function AppLayout() {
  useScrollToTopOnNavigate()
  const { session } = useSession()
  useSocialBadgeRefresh(session.profile.onboarded)
  const tour = useTour()
  const { pathname } = useLocation()
  // 冒険の画面は、地図を画面いっぱいに出す（ページはスクロールしない）
  const fullScreen = pathname === '/adventure'
  // ホームは、ヘッダーと下のメニューの間に収める（ページはスクロールしない。収まらない小さな画面だけ中でスクロール）
  const fitScreen = pathname === '/'
  // 操作ガイドを出している間は、ページの最後までガイドに隠れずに見えるよう下を空ける
  const demoMode = testTools() !== null
  const guiding = tour.active && demoMode

  // 初回はキャラクター作成から始める
  if (!session.profile.onboarded) return <Navigate to="/welcome" replace />

  return (
    <div className={fullScreen || fitScreen ? 'flex h-dvh flex-col overflow-hidden' : 'min-h-dvh'}>
      <header className="sticky top-0 z-30 shrink-0 border-b-[3px] border-ink bg-mikan-500">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-2 md:max-w-3xl lg:max-w-6xl lg:px-6 lg:py-3">
          <Link
            to="/"
            className="min-w-0 truncate font-pixel text-base text-white [text-shadow:2px_2px_0_var(--color-ink)] min-[400px]:text-lg lg:text-2xl"
          >
            EhimeWalk
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 min-[400px]:gap-2 lg:gap-4">
            <p className="hidden font-pixel text-white [text-shadow:1px_1px_0_var(--color-ink)] lg:block">
              歩く楽しさが、健康と愛媛の未来をつくる。
            </p>
            <MikanPointBadge />
            <CoinBadge />
            <SoundToggleButton />
          </div>
        </div>
        {api.mode === 'mock' && api.persistent && (
          <p role="status" className="bg-mikan-100 px-4 py-1.5 text-center text-sm font-bold text-mikan-800">
            モック動作中：データはこの端末だけに保存されます
          </p>
        )}
        {/* デモモード中は、どの画面からもデモの操作（コイン・歩数の追加など）へ行ける */}
      {demoMode && (
        <Link
          to={demoPanelPath()}
          className="block bg-seto-100 px-4 py-1 text-center text-xs font-bold text-seto-700 underline"
        >
          デモモード中：コイン・歩数の追加、オン・オフはここ
        </Link>
      )}
      {!api.persistent && (
          <p role="alert" className="bg-red-50 px-4 py-1.5 text-center text-sm font-bold text-red-800">
            このブラウザではデータを保存できません。ページを再読み込みすると進行状況が消えます
          </p>
        )}
      </header>

      {fullScreen ? (
        // 地図は、ヘッダーと下のメニューの間をすべて使う（パソコンでは左のメニューの横）
        <div className="flex min-h-0 w-full flex-1 lg:mx-auto lg:max-w-6xl lg:gap-6 lg:px-6 lg:py-6">
          <SideNav />
          <main className="relative min-h-0 min-w-0 flex-1 pb-[calc(4.4rem+3px+env(safe-area-inset-bottom))] lg:pb-0">
            <Outlet />
          </main>
        </div>
      ) : fitScreen ? (
        <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 md:max-w-3xl lg:max-w-6xl lg:gap-6 lg:px-6 lg:py-6">
          <SideNav />
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pt-2 pb-[calc(4.4rem+3px+env(safe-area-inset-bottom)+0.5rem)] lg:px-0 lg:pt-0 lg:pb-0">
            <PullToRefresh onRefresh={refreshEverything} fill>
              <Outlet />
            </PullToRefresh>
          </main>
        </div>
      ) : (
        <div className="mx-auto max-w-md md:max-w-3xl lg:flex lg:max-w-6xl lg:gap-6 lg:px-6 lg:pt-6">
          <SideNav />
          <main className={`min-w-0 px-4 pt-4 lg:flex-1 lg:px-0 lg:pt-0 ${guiding ? 'pb-[22rem] lg:pb-80' : 'pb-28 lg:pb-10'}`}>
            <PullToRefresh onRefresh={refreshEverything}>
              <Outlet />
            </PullToRefresh>
          </main>
        </div>
      )}

      <BottomNav />
      {/* アプリを開いたら歩数の計測を自動で始める（どの画面でも計測・同期を続ける） */}
      <PedometerController />
      {/* 操作ガイド（管理者が発表・説明に使う） */}
      <TourGuide />
    </div>
  )
}
