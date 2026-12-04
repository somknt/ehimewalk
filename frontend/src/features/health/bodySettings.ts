// からだの情報（身長・体重・歩幅。どれも任意）。距離とカロリーの計算に使う。
// 健康に関わる情報なので、この端末（localStorage）だけに保存し、サーバーには送らない
import { useSyncExternalStore } from 'react'
import { BODY_LIMITS, type BodySettings } from '../../domain/health'

const KEY = 'ewq.body'
type Listener = () => void
const listeners = new Set<Listener>()
let cache: BodySettings | null = null

function clean(raw: unknown): BodySettings {
  const result: BodySettings = {}
  if (!raw || typeof raw !== 'object') return result
  for (const field of ['heightCm', 'weightKg', 'strideCm'] as const) {
    const value = (raw as Record<string, unknown>)[field]
    const { min, max } = BODY_LIMITS[field]
    if (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max) result[field] = Math.round(value * 10) / 10
  }
  return result
}

function read(): BodySettings {
  if (cache) return cache
  try {
    cache = clean(JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null'))
  } catch {
    cache = {}
  }
  return cache
}

export const bodySettings = {
  get: read,
  /** 保存する（範囲の外の値と空欄は保存しない） */
  set(next: BodySettings) {
    cache = clean(next)
    try {
      if (Object.keys(cache).length === 0) globalThis.localStorage?.removeItem(KEY)
      else globalThis.localStorage?.setItem(KEY, JSON.stringify(cache))
    } catch {
      // 保存できなくても、この画面を開いている間は使う
    }
    listeners.forEach((listener) => listener())
  },
  clear() {
    this.set({})
  },
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useBodySettings(): BodySettings {
  return useSyncExternalStore(bodySettings.subscribe, bodySettings.get)
}
