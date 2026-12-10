import { useRef, type TouchEvent } from 'react'

/** 横に何 px 動かしたらスワイプとみなすか */
const MIN_DISTANCE = 60
/** 横の動きが縦の何倍以上ならスワイプ（縦のスクロールと取り合わない） */
const HORIZONTAL_RATIO = 1.8
/** これより長く触れていたら、スワイプではない（ゆっくりなぞっただけ） */
const MAX_DURATION_MS = 800
/** 画面の端から始めた操作は無視する（iPhone の「端から横にスワイプして戻る」と取り合わない） */
const EDGE_PX = 24

/** 中から始めたスワイプでは切り替えない場所（地図・入力欄・横にスクロールできる物） */
function ignoresSwipe(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  if (target.closest('[data-no-swipe], input, textarea, select, .maplibregl-map')) return true
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflowX = getComputedStyle(el).overflowX
      if (overflowX === 'auto' || overflowX === 'scroll') return true
    }
  }
  return false
}

/** 入れ子のスワイプで、内側が切り替えたら外側は何もしない（同じ指の動きで 2 つ動かない） */
const handled = new WeakSet<Event>()

/**
 * 左右のスワイプ。onSwipe('next') は左へスワイプ（次へ）、'prev' は右へ（前へ）。
 * onSwipe が false を返したら（もう先がない）、外側のスワイプに任せる
 */
export function useSwipe(onSwipe: (direction: 'next' | 'prev') => boolean) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null)
  return {
    onTouchStart: (event: TouchEvent) => {
      const touch = event.touches[0]
      if (event.touches.length !== 1 || !touch || ignoresSwipe(event.target)) {
        start.current = null
        return
      }
      if (touch.clientX < EDGE_PX || touch.clientX > window.innerWidth - EDGE_PX) {
        start.current = null
        return
      }
      start.current = { x: touch.clientX, y: touch.clientY, t: Date.now() }
    },
    onTouchEnd: (event: TouchEvent) => {
      const from = start.current
      start.current = null
      const touch = event.changedTouches[0]
      if (!from || !touch || handled.has(event.nativeEvent)) return
      const dx = touch.clientX - from.x
      const dy = touch.clientY - from.y
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO || Date.now() - from.t > MAX_DURATION_MS) return
      if (onSwipe(dx < 0 ? 'next' : 'prev')) handled.add(event.nativeEvent)
    },
  }
}
