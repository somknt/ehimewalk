import { useEffect, useRef } from 'react'
import { api } from '../../api'
import { pedometer, STEPS_SYNCED_EVENT } from './pedometer'
import { usePedometer } from './usePedometer'

/** 計測中、数えた歩数をサーバー（モック）に送ってコインに変える間隔 */
const SYNC_INTERVAL_MS = 10_000

/**
 * アプリ全体の歩数計の管理（共通レイアウトに 1 つだけ置く）。
 * - アプリを開いたら自動で計測を始める
 * - どの画面を開いていても、計測中は一定間隔で歩数を同期する。画面を離れるときにも同期する
 * - iPhone などで許可が必要なときの確認は、ホームの「はじめての確認」と設定の画面で出す
 */
export function PedometerController() {
  const state = usePedometer()
  const counting = state.status === 'counting'
  const lastSynced = useRef<number | null>(null)

  useEffect(() => {
    pedometer.autoStart()
  }, [])

  useEffect(() => {
    if (!counting) return
    const sync = async () => {
      const steps = pedometer.getSnapshot().todaySteps
      if (steps === lastSynced.current) return
      lastSynced.current = steps
      try {
        await api.syncSteps()
        window.dispatchEvent(new Event(STEPS_SYNCED_EVENT))
      } catch {
        // 次の間隔で送り直す
        lastSynced.current = null
      }
    }
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void sync()
    }
    const timer = setInterval(() => void sync(), SYNC_INTERVAL_MS)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', onHidden)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', onHidden)
      // 止めたときに、最後の歩数を送る
      void sync()
    }
  }, [counting])

  // 許可の確認は、ホームの「はじめての確認」（FirstPermissionPrompt）と設定の画面で出す
  return null
}
