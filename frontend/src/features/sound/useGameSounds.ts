import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { balanceStore } from '../../hooks/useBalance'
import { initSound, playSound, setBgmScene, type SoundName } from './sound'

/** タップした場所に合わせた音（data-sound="none" で鳴らさない、data-sound="名前" でその音） */
function soundForClick(target: EventTarget | null): SoundName | null {
  if (!(target instanceof Element)) return null
  const el = target.closest<HTMLElement>('button, a[href], [role="tab"], [role="switch"], input[type="checkbox"], input[type="radio"], select, summary')
  if (!el) return null
  const custom = el.closest<HTMLElement>('[data-sound]')?.dataset.sound
  if (custom === 'none') return null
  if (custom) return custom as SoundName
  if (el.closest('nav[aria-label="メインメニュー"]')) return 'nav'
  if (el.getAttribute('role') === 'tab' || el.closest('nav[aria-label="ガチャ・着せ替えの切り替え"]')) return 'tab'
  if (el.matches('input[type="checkbox"], [role="switch"]')) return 'toggle'
  if (el.matches('input[type="radio"]')) return 'tab'
  return 'tap'
}

/** アプリ全体の音：ボタンの音・コインが増えた音・画面ごとの BGM */
export function useGameSounds() {
  const { pathname } = useLocation()

  useEffect(() => {
    initSound()
    const onClick = (event: MouseEvent) => {
      const name = soundForClick(event.target)
      if (name) playSound(name)
    }
    document.addEventListener('click', onClick, true)

    // コインが増えたら鳴らす（歩数・ログインボーナス・報酬・デモ操作など、どこで増えても同じ音）
    let last: number | null = null
    const unsubscribe = balanceStore.subscribe(() => {
      const state = balanceStore.getSnapshot()
      if (state.status !== 'ready') return
      const value = state.balance.balance
      if (last !== null && value > last) playSound('coin')
      last = value
    })
    return () => {
      document.removeEventListener('click', onClick, true)
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    setBgmScene(pathname.startsWith('/adventure') ? 'adventure' : 'town')
  }, [pathname])
}
