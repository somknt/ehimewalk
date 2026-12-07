import { useEffect, useRef, useState } from 'react'
import { api, toUserMessage } from '../../api'
import { isStandalone, PENDING_KEY, shortcutRunUrl } from './shortcut'

/** ショートカットから戻ってきてから、結果を読み直すまでの待ち時間（送信が終わるのを待つ） */
const RETURN_DELAY_MS = 1500

/**
 * 「iPhoneの歩数を取り込む」ボタン。合言葉を作って、iPhone のショートカットを開く。
 * ショートカットから戻ってきたら onReturned を呼ぶ（画面が歩数を読み直す）
 */
export function IphoneImportButton({
  variant = 'primary',
  label = 'iPhoneの歩数を取り込む',
  onReturned,
}: {
  variant?: 'primary' | 'chip'
  label?: string
  onReturned?: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const onReturnedRef = useRef(onReturned)
  useEffect(() => {
    onReturnedRef.current = onReturned
  }, [onReturned])

  // ショートカットから戻ってきた（画面が見えるようになった）ら読み直す
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !sessionStorage.getItem(PENDING_KEY)) return
      sessionStorage.removeItem(PENDING_KEY)
      setBusy(false)
      timer = setTimeout(() => onReturnedRef.current?.(), RETURN_DELAY_MS)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearTimeout(timer)
    }
  }, [])

  const run = async () => {
    setBusy(true)
    setError(null)
    try {
      const { token } = await api.createStepImportToken()
      // Safari で開いているときだけ、終わったらこの画面に戻す（ホーム画面のアプリは Safari と別なので戻さない）
      const url = shortcutRunUrl(token, isStandalone() ? null : window.location.origin)
      sessionStorage.setItem(PENDING_KEY, String(Date.now()))
      window.location.href = url
      // ショートカットが開かなかったとき（入っていない端末など）にボタンを戻す
      setTimeout(() => setBusy(false), 4000)
    } catch (e) {
      setError(toUserMessage(e))
      setBusy(false)
    }
  }

  const className =
    variant === 'chip'
      ? 'inline-flex min-h-9 items-center gap-1 rounded-full border-2 border-ink bg-white px-2.5 text-xs font-bold whitespace-nowrap shadow-[0_2px_0_0_var(--color-ink)] disabled:opacity-60'
      : 'rpg-button w-full bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60'
  return (
    <>
      <button type="button" onClick={() => void run()} disabled={busy} className={className} title={error ?? undefined}>
        {variant === 'chip' && <HeartIcon />}
        {busy ? '開いています…' : label}
      </button>
      {error && variant === 'primary' && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </>
  )
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="shrink-0">
      <path d="M8 14 2 8.2A3.6 3.6 0 0 1 8 3.5a3.6 3.6 0 0 1 6 4.7Z" fill="#ef4444" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
