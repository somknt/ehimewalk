// 現在地を地図に表示するかの、利用者の選択（この端末に保存する）。
// ホームの「はじめての確認」・設定の画面・冒険の地図で同じ値を使う。
// - allowed：使う（地図を開いている間だけ現在地を取得する）
// - declined：使わない（「あとで」を含む。設定の画面からいつでも変えられる）
// - null：まだ決めていない
import { useSyncExternalStore } from 'react'

export type LocationChoice = 'allowed' | 'declined' | null

const KEY = 'ewq.location.choice'
const listeners = new Set<() => void>()

function read(): LocationChoice {
  try {
    const v = globalThis.localStorage?.getItem(KEY)
    return v === 'allowed' || v === 'declined' ? v : null
  } catch {
    return null
  }
}

let current: LocationChoice = read()

export function getLocationChoice(): LocationChoice {
  return current
}

export function setLocationChoice(choice: Exclude<LocationChoice, null>): void {
  current = choice
  try {
    globalThis.localStorage?.setItem(KEY, choice)
  } catch {
    // 保存できなくても、開いている間は覚えておく
  }
  listeners.forEach((l) => l())
}

/** すべてのデータを削除したとき（まだ決めていない状態に戻す） */
export function clearLocationChoice(): void {
  current = null
  try {
    globalThis.localStorage?.removeItem(KEY)
  } catch {
    // 消せなくても続ける
  }
  listeners.forEach((l) => l())
}

export function useLocationChoice(): LocationChoice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => current,
  )
}

export const hasGeolocation = () => typeof navigator !== 'undefined' && Boolean(navigator.geolocation)

/**
 * ブラウザの位置情報の確認を出す（ボタンを押したときに呼ぶ）。位置は使わずに捨てる。
 * 許可されたら true、許可されなかったら false
 */
export function requestBrowserLocation(): Promise<boolean> {
  if (!hasGeolocation()) return Promise.resolve(false)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve(true),
      (error) => resolve(error.code !== 1),
      { timeout: 15_000, maximumAge: 60_000 },
    )
  })
}
