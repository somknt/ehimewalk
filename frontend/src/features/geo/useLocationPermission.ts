import { useCallback, useEffect, useState } from 'react'
import { hasGeolocation, setLocationChoice, useLocationChoice } from './locationChoice'

/**
 * 地図で現在地を表示してよいか。
 * - unknown：確認中
 * - ask：まだ決めていない（アプリの中で、使い道を説明してから許可を求める。ふだんはホームの「はじめての確認」で聞く）
 * - granted：使う（地図を開いている間だけ現在地を取得する）
 * - declined：使わないと選んだ（「あとで」を含む。設定の画面から変えられる）
 * - denied：ブラウザの設定で許可されていない
 * - unavailable：位置情報を使えない端末・ブラウザ
 */
export type LocationPermission = 'unknown' | 'ask' | 'granted' | 'declined' | 'denied' | 'unavailable'

export function useLocationPermission() {
  const choice = useLocationChoice()
  // ブラウザの許可の状態（教えてくれないブラウザでは 'unsupported'）
  const [browser, setBrowser] = useState<PermissionState | 'unsupported' | 'unknown'>(() =>
    hasGeolocation() && !navigator.permissions?.query ? 'unsupported' : 'unknown',
  )
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // iPhone の Safari などは、許可の状態を教えてくれないことがある（そのときは 'unsupported' のまま）
    if (!hasGeolocation() || !navigator.permissions?.query) return
    let ignore = false
    {
      navigator.permissions.query({ name: 'geolocation' }).then(
        (status) => {
          if (ignore) return
          setBrowser(status.state)
          status.onchange = () => setBrowser(status.state)
        },
        () => !ignore && setBrowser('unsupported'),
      )
    }
    return () => {
      ignore = true
    }
  }, [])

  const permission: LocationPermission = !hasGeolocation()
    ? 'unavailable'
    : browser === 'unknown'
      ? 'unknown'
      : browser === 'denied' || failed
        ? 'denied'
        : choice === 'declined'
          ? 'declined'
          : choice === 'allowed' || browser === 'granted'
            ? 'granted'
            : 'ask'

  /** 「許可する」を押したとき。この後の位置の取得でブラウザの確認が表示される */
  const allow = useCallback(() => {
    setFailed(false)
    setLocationChoice('allowed')
  }, [])
  const decline = useCallback(() => setLocationChoice('declined'), [])
  /** 位置の取得に失敗したとき（code 1 は「許可されなかった」） */
  const onError = useCallback((code: number) => {
    if (code === 1) setFailed(true)
  }, [])

  return { permission, allow, decline, onError }
}
