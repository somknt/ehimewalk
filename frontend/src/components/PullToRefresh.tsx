// 画面の一番上で下に引っぱって離すと、内容を読み込み直す（スマホのアプリによくある「引っぱって更新」）。
// - ページ全体の再読み込みはしない（ブラウザの「引っぱって再読み込み」は、この画面にいる間は止める）
// - 引っぱれないパソコンのために、呼び出し側で「更新」ボタンも置く
import { useEffect, useRef, useState, type ReactNode } from 'react'

/** これだけ引っぱったら（px）、離したときに更新する */
const THRESHOLD = 64
/** 指の動きに対して、表示が動く割合（引っぱりすぎないように） */
const RESISTANCE = 0.5
const MAX_PULL = 96

export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: ReactNode }) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  // イベントの中から最新の値を読むため ref にも持つ
  const state = useRef({ startY: null as number | null, pull: 0, refreshing: false })
  const onRefreshRef = useRef(onRefresh)
  useEffect(() => {
    onRefreshRef.current = onRefresh
  }, [onRefresh])

  useEffect(() => {
    // ブラウザ自体の「引っぱって再読み込み」（ページ全体の読み込み直し）を止める
    const root = document.documentElement
    const before = root.style.overscrollBehaviorY
    root.style.overscrollBehaviorY = 'contain'

    const setPullBoth = (value: number) => {
      state.current.pull = value
      setPull(value)
    }
    const onTouchStart = (event: TouchEvent) => {
      if (state.current.refreshing || event.touches.length !== 1 || window.scrollY > 0) {
        state.current.startY = null
        return
      }
      state.current.startY = event.touches[0].clientY
    }
    const onTouchMove = (event: TouchEvent) => {
      const { startY } = state.current
      if (startY === null) return
      const dy = event.touches[0].clientY - startY
      if (dy <= 0 || window.scrollY > 0) {
        if (state.current.pull > 0) setPullBoth(0)
        return
      }
      // 下に引っぱっている間は、ページを動かさない
      if (event.cancelable) event.preventDefault()
      setPullBoth(Math.min(MAX_PULL, dy * RESISTANCE))
    }
    const onTouchEnd = () => {
      const ready = state.current.startY !== null && state.current.pull >= THRESHOLD
      state.current.startY = null
      setPullBoth(0)
      if (!ready) return
      state.current.refreshing = true
      setRefreshing(true)
      void onRefreshRef.current().finally(() => {
        state.current.refreshing = false
        setRefreshing(false)
      })
    }
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
    return () => {
      root.style.overscrollBehaviorY = before
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [])

  const height = refreshing ? 44 : pull
  const label = refreshing ? '更新しています…' : pull >= THRESHOLD ? '離すと更新します' : '下に引っぱって更新'
  return (
    <div>
      <div
        aria-hidden={!refreshing}
        className="flex items-end justify-center overflow-hidden text-sm font-bold text-ink-soft transition-[height] duration-150"
        style={{ height }}
      >
        {height > 0 && (
          <span className="mb-2 inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`inline-block ${refreshing ? 'animate-spin' : ''}`}
              style={refreshing ? undefined : { transform: `rotate(${Math.min(1, pull / THRESHOLD) * 180}deg)` }}
            >
              ↓
            </span>
            {label}
          </span>
        )}
      </div>
      {/* 読み上げ：更新を始めたことだけを伝える */}
      <p role="status" className="sr-only">
        {refreshing ? '更新しています' : ''}
      </p>
      {children}
    </div>
  )
}
