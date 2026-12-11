// はじめての確認（ホームで 1 回だけ）：歩数のセンサーと、地図の現在地をまとめて聞く。
// - 聞くのは、まだ決めていないものだけ（Android などセンサーの許可が要らない端末では、歩数は聞かない）
// - 「まとめて許可する」：歩数のセンサー → 位置情報の順に、端末の確認が出る
// - 「あとで」：どちらも使わない。ホームの「設定」（設定の画面）から、いつでも変えられる
import { useState } from 'react'
import { requestBrowserLocation, setLocationChoice } from '../geo/locationChoice'
import { useLocationPermission } from '../geo/useLocationPermission'
import { pedometer } from '../pedometer/pedometer'
import { usePedometer } from '../pedometer/usePedometer'
import { readFirstPromptDone, writeFirstPromptDone } from './firstPromptStore'

function Item({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return (
    <li className="flex gap-3 rounded-xl border-2 border-ink/20 bg-cream p-3">
      <span aria-hidden="true" className="text-2xl leading-none">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-ink-soft">{detail}</span>
      </span>
    </li>
  )
}

export function FirstPermissionPrompt() {
  const [done, setDone] = useState(readFirstPromptDone)
  const pedometerState = usePedometer()
  const location = useLocationPermission()
  const askSteps = pedometerState.status === 'needs_permission'
  const askLocation = location.permission === 'ask'
  if (done || (!askSteps && !askLocation)) return null

  const finish = () => {
    writeFirstPromptDone()
    setDone(true)
  }
  const allowAll = () => {
    // 端末の確認は、ボタンを押したその場で出す必要がある（歩数のセンサーを先に）
    if (askSteps) void pedometer.start()
    if (askLocation) {
      setLocationChoice('allowed')
      void requestBrowserLocation()
    }
    finish()
  }
  const later = () => {
    if (askLocation) setLocationChoice('declined')
    finish()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-permission-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center"
    >
      <div className="w-full max-w-sm rounded-2xl border-[4px] border-ink bg-white p-5 shadow-[0_6px_0_0_var(--color-ink)]">
        <h2 id="first-permission-title" className="font-pixel text-xl">
          はじめに、使ってよいか教えてください
        </h2>
        <ul className="mt-3 space-y-2">
          {askSteps && <Item icon="👟" title="歩数を数える" detail="スマートフォンの動きのセンサーで歩数を数えます。センサーの値は外部に送りません。" />}
          {askLocation && (
            <Item
              icon="📍"
              title="現在地を地図に表示する"
              detail="冒険の地図で、キャラクターが現在地に合わせて歩きます。地図を開いている間だけ使い、保存しません（チェックインの判定にだけ使います）。"
            />
          )}
        </ul>
        <p className="mt-3 text-sm">このあと表示される確認で「許可」を選んでください。</p>
        <button type="button" onClick={allowAll} className="rpg-button mt-3 w-full bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]">
          {askSteps && askLocation ? 'まとめて許可する' : '許可する'}
        </button>
        <button type="button" onClick={later} className="rpg-button mt-2 w-full bg-white">
          あとで
        </button>
        <p className="mt-2 text-center text-xs text-ink-soft">あとから、ホームの右上の「設定」で変えられます。</p>
      </div>
    </div>
  )
}
