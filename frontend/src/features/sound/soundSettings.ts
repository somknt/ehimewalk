import { useSyncExternalStore } from 'react'

/** 音の設定（この端末だけに保存する） */
export interface SoundSettings {
  /** 画面右上のボタンで、すべての音を消す */
  muted: boolean
  /** 効果音 */
  se: boolean
  /** BGM */
  bgm: boolean
  volume: SoundVolume
}

export type SoundVolume = 'low' | 'mid' | 'high'
export const SOUND_VOLUMES: Record<SoundVolume, number> = { low: 0.35, mid: 0.6, high: 0.9 }

const STORAGE_KEY = 'ewq.sound.v1'
const DEFAULTS: SoundSettings = { muted: false, se: true, bgm: true, volume: 'mid' }

function read(): SoundSettings {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (!raw) return DEFAULTS
    const value = JSON.parse(raw) as Partial<SoundSettings>
    return {
      muted: typeof value.muted === 'boolean' ? value.muted : DEFAULTS.muted,
      se: typeof value.se === 'boolean' ? value.se : DEFAULTS.se,
      bgm: typeof value.bgm === 'boolean' ? value.bgm : DEFAULTS.bgm,
      volume: value.volume && value.volume in SOUND_VOLUMES ? value.volume : DEFAULTS.volume,
    }
  } catch {
    return DEFAULTS
  }
}

let state: SoundSettings = read()
const listeners = new Set<() => void>()

export const soundSettings = {
  get: () => state,
  update(patch: Partial<SoundSettings>) {
    state = { ...state, ...patch }
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // 保存できなくても、この画面の間は設定を使う
    }
    for (const listener of listeners) listener()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(soundSettings.subscribe, soundSettings.get, soundSettings.get)
}
