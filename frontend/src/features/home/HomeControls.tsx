// ホームの小さな操作（スクロールしないホームに収まるよう、カードにせず 1 行にまとめる）
import { useEffect, useRef, useState } from 'react'
import { testTools } from '../admin/testMode'
import { api, ApiError, DEMO_STEP_AMOUNTS, type DemoStepAmount, type DemoTools } from '../../api'
import { CoinIcon } from '../../components/CoinBadge'
import { useAction } from '../../hooks/useAction'
import { useBalance } from '../../hooks/useBalance'
import { Link } from 'react-router'
import {
  getHealthConnectState,
  isAndroidApp,
  requestHealthConnectPermission,
  type HealthConnectState,
} from '../../api/stepProviders/healthConnectStepProvider'
import { NAV_ICONS } from '../../components/icons'
import { PixelArt } from '../../components/PixelArt'
import { IphoneImportButton } from '../iphoneSteps/IphoneImportButton'
import { isIosDevice, isShortcutSetupDone } from '../iphoneSteps/shortcut'
import { STEP_CONNECT_PATH, type PhoneOs } from '../stepConnect/stepConnect'
import { pedometer, STEPS_SYNCED_EVENT } from '../pedometer/pedometer'
import { usePedometer } from '../pedometer/usePedometer'

const CHIP = 'inline-flex min-h-9 items-center gap-1 rounded-full border-2 px-2.5 text-xs font-bold whitespace-nowrap'

/**
 * 歩数の計測の状態（計測中・準備中・センサーなし）と、止まっているときの「はじめる」。
 * 歩数を同期したら onSynced でホームを読み直す
 */
export function PedometerChip({ onSynced }: { onSynced: () => void }) {
  const state = usePedometer()
  const onSyncedRef = useRef(onSynced)
  useEffect(() => {
    onSyncedRef.current = onSynced
  }, [onSynced])
  useEffect(() => {
    const listener = () => onSyncedRef.current()
    window.addEventListener(STEPS_SYNCED_EVENT, listener)
    return () => window.removeEventListener(STEPS_SYNCED_EVENT, listener)
  }, [])

  if (state.status === 'counting') {
    return (
      <span className={`${CHIP} border-leaf-600 bg-leaf-50 text-leaf-700`} title="アプリを開いている間、センサーで歩数を数えています">
        <span className="size-2 rounded-full bg-leaf-500 motion-safe:animate-pulse" aria-hidden="true" />
        計測中
      </span>
    )
  }
  if (state.status === 'starting') return <span className={`${CHIP} border-seto-600 bg-seto-50 text-seto-700`}>センサー準備中</span>
  if (state.status === 'unsupported') {
    return (
      <span className={`${CHIP} border-gray-400 bg-gray-50 text-gray-700`} title="この端末・ブラウザでは動きのセンサーを使えません。スマートフォンで開いてください">
        センサーなし
      </span>
    )
  }
  // 止まっている・許可がまだ・許可されなかった
  return (
    <button
      type="button"
      onClick={() => void pedometer.start()}
      className={`${CHIP} border-ink bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]`}
      title={state.status === 'denied' ? 'センサーの利用が許可されませんでした。iPhone の場合は、ページを開き直して「許可」を選んでください' : undefined}
    >
      {state.status === 'denied' ? 'もう一度許可する' : '計測をはじめる'}
    </button>
  )
}

const LINK_CHIP = `${CHIP} border-ink bg-white text-ink shadow-[0_2px_0_0_var(--color-ink)]`

/** 歩数計連携の画面へ（iPhone・Android の説明を選べる） */
function StepConnectLink({ os }: { os?: PhoneOs }) {
  return (
    <Link to={os ? `${STEP_CONNECT_PATH}?os=${os}` : STEP_CONNECT_PATH} className={LINK_CHIP} data-tour="home-step-connect">
      歩数計連携
    </Link>
  )
}

/**
 * 歩数計連携（アプリを閉じていた間の歩数の取り込み）。
 * - iPhone で設定が済んでいる：押すとすぐ取り込む（毎日の操作を 1 回にする）。横の小さな歯車から説明の画面へ
 * - Android アプリ：ヘルスコネクトの許可（AndroidHealthChip）
 * - それ以外（はじめての iPhone・Android のブラウザ・パソコン）：歩数計連携の画面へ
 * 取り込んだ・許可したら onChanged でホームを読み直す
 */
export function StepConnectChip({ onChanged }: { onChanged: () => void }) {
  if (isIosDevice() && isShortcutSetupDone()) {
    return (
      <span className="inline-flex items-center gap-1">
        <IphoneImportButton variant="chip" label="歩数を取り込む" onReturned={onChanged} />
        <Link
          to={`${STEP_CONNECT_PATH}?os=iphone`}
          aria-label="歩数計連携の設定・説明"
          title="歩数計連携の設定・説明"
          className="inline-flex size-9 items-center justify-center rounded-full border-2 border-ink bg-white shadow-[0_2px_0_0_var(--color-ink)]"
        >
          <PixelArt width={8} height={8} layers={[NAV_ICONS.settings]} style={{ width: 16, height: 16 }} />
        </Link>
      </span>
    )
  }
  if (isAndroidApp()) return <AndroidHealthChip onGranted={onChanged} />
  return <StepConnectLink />
}

/**
 * Android アプリだけ：ヘルスコネクトの歩数の読み取りの許可。許可がまだなら「歩数を許可」、許可ずみなら「ヘルスコネクト」。
 * ヘルスコネクトが無ければ「歩数計連携」（説明の画面へ）。
 * 許可したら onGranted でホームを読み直す（アプリを閉じていた間の歩数も入る）
 */
function AndroidHealthChip({ onGranted }: { onGranted: () => void }) {
  const [state, setState] = useState<HealthConnectState | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!isAndroidApp()) return
    let alive = true
    void getHealthConnectState().then((s) => alive && setState(s))
    return () => {
      alive = false
    }
  }, [])
  if (!isAndroidApp() || state === null) return null
  if (state === 'unavailable') return <StepConnectLink os="android" />
  if (state === 'ready') {
    return (
      <Link
        to={`${STEP_CONNECT_PATH}?os=android`}
        className={`${CHIP} border-leaf-600 bg-leaf-50 text-leaf-700`}
        title="ヘルスコネクトの歩数を使っています（アプリを閉じていた間の歩数も入ります）"
      >
        ヘルスコネクト
      </Link>
    )
  }
  const ask = async () => {
    setError(null)
    try {
      if (await requestHealthConnectPermission()) {
        setState('ready')
        onGranted()
      } else {
        setError('歩数の読み取りが許可されませんでした')
      }
    } catch {
      setError('ヘルスコネクトを開けませんでした')
    }
  }
  return (
    <button
      type="button"
      onClick={() => void ask()}
      title={error ?? 'ヘルスコネクトの歩数を読むと、アプリを閉じていた間の歩数も入ります'}
      className={`${CHIP} border-ink bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]`}
    >
      {error ? 'もう一度許可する' : '歩数を許可'}
    </button>
  )
}

/** ログインボーナス（受け取っていなければボタン、受け取ったら小さく「受け取り済み」） */
export function LoginBonusChip() {
  const balanceState = useBalance()
  const claim = useAction(() => api.claimLoginBonus())
  if (balanceState.status !== 'ready') return null
  const { loginBonusClaimedToday, loginBonusAmount } = balanceState.balance
  if (loginBonusClaimedToday) {
    return (
      <span role="status" className={`${CHIP} border-mikan-300 bg-mikan-50 text-mikan-800`}>
        ログボ受け取り済み
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={() => void claim.run()}
      disabled={claim.pending}
      data-tour="login-bonus"
      title={claim.error ?? '毎日ログインするだけでもらえます'}
      className={`${CHIP} border-ink bg-white text-ink shadow-[0_2px_0_0_var(--color-ink)] disabled:opacity-60`}
    >
      <CoinIcon size={14} />
      ログボ +{loginBonusAmount}
    </button>
  )
}

/** テスト用の操作：今日の歩数を足す（管理者がテスト用の操作をオンにしたときだけ）。コインの追加などは管理者ツール */
export function DemoStepsBar({ onStepsChanged }: { onStepsChanged: () => void }) {
  const demo = testTools()
  if (!demo) return null
  return <DemoStepsButtons demo={demo} onStepsChanged={onStepsChanged} />
}

function DemoStepsButtons({ demo, onStepsChanged }: { demo: DemoTools; onStepsChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const add = async (steps: DemoStepAmount) => {
    setBusy(true)
    try {
      const result = await demo.addSteps(steps)
      setMessage(`+${result.awardedPoints.toLocaleString('ja-JP')}pt`)
      onStepsChanged()
    } catch (e) {
      setMessage(e instanceof ApiError ? e.userMessage : '追加できませんでした')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex items-center gap-1.5 rounded-xl border-2 border-dashed border-seto-600 bg-seto-50 px-2 py-1">
      <span className="shrink-0 text-[11px] leading-tight font-bold text-seto-700">
        デモ
        <br />
        歩数
      </span>
      <div className="grid flex-1 grid-cols-4 gap-1">
        {DEMO_STEP_AMOUNTS.map((steps) => (
          <button
            key={steps}
            type="button"
            disabled={busy}
            data-tour={`demo-steps-${steps}`}
            onClick={() => void add(steps)}
            className="min-h-9 rounded-lg border-2 border-ink bg-white px-0.5 text-xs font-bold shadow-[0_2px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none disabled:opacity-60"
          >
            +{steps >= 10000 ? `${steps / 10000}万` : steps >= 1000 ? `${steps / 1000}千` : steps}
          </button>
        ))}
      </div>
      <span role="status" className="w-12 shrink-0 text-center text-[11px] leading-tight font-bold text-leaf-700">
        {message}
      </span>
    </div>
  )
}
