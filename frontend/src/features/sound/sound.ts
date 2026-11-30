// ゲームの効果音と BGM。音のファイルは使わず、Web Audio API でファミコン風の音をその場で作る。
// - ブラウザは、画面に一度さわるまで音を出せない。最初のタップで音の準備をする（unlock）
// - 音が出せない環境・失敗したときは、何もしない（アプリの動きは止めない）
import { BGM_TRACKS, noteFreq, type BgmScene } from './bgmTracks'
import { SOUND_VOLUMES, soundSettings } from './soundSettings'

export type SoundName =
  | 'tap'
  | 'tab'
  | 'nav'
  | 'toggle'
  | 'coin'
  | 'gachaShake'
  | 'gachaN'
  | 'gachaR'
  | 'gachaSR'
  | 'gachaSSR'
  | 'equip'
  | 'success'
  | 'fanfare'
  | 'ai'
  | 'friend'
  | 'cheer'
  | 'error'
  | 'start'
  | 'guide'
  | 'arrive'

type Wave = OscillatorType | 'pulse25' | 'pulse12'

interface Engine {
  ctx: AudioContext
  master: GainNode
  se: GainNode
  bgm: GainNode
  noise: AudioBuffer
  waves: Record<'pulse25' | 'pulse12', PeriodicWave>
}

let engine: Engine | null = null
let unlocked = false
const lastPlayed = new Map<SoundName, number>()

type AudioContextCtor = typeof AudioContext
const audioContextCtor = (): AudioContextCtor | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext)

/** パルス波（ファミコンの矩形波に近い音色）。duty：音の「細さ」 */
function pulseWave(ctx: AudioContext, duty: number): PeriodicWave {
  const n = 32
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty)
  return ctx.createPeriodicWave(real, imag)
}

function createEngine(): Engine | null {
  const Ctor = audioContextCtor()
  if (!Ctor) return null
  const ctx = new Ctor()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -12
  compressor.ratio.value = 6
  const master = ctx.createGain()
  const se = ctx.createGain()
  const bgm = ctx.createGain()
  se.connect(master)
  bgm.connect(master)
  master.connect(compressor)
  compressor.connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const e: Engine = { ctx, master, se, bgm, noise, waves: { pulse25: pulseWave(ctx, 0.25), pulse12: pulseWave(ctx, 0.125) } }
  applySettings(e)
  return e
}

function applySettings(e: Engine) {
  const s = soundSettings.get()
  const t = e.ctx.currentTime
  e.master.gain.setTargetAtTime(s.muted ? 0 : SOUND_VOLUMES[s.volume], t, 0.03)
  e.se.gain.setTargetAtTime(s.se ? 1 : 0, t, 0.03)
  e.bgm.gain.setTargetAtTime(s.bgm ? 1 : 0, t, 0.08)
}

// ---- 音の部品 ----

interface ToneOptions {
  wave?: Wave
  vol?: number
  /** 音の終わりの高さ（ピッチを滑らせる） */
  slideTo?: number
  attack?: number
  /** 音を伸ばす割合（0〜1）。残りで小さくなって消える */
  sustain?: number
  out?: AudioNode
}

function tone(e: Engine, freq: number, start: number, dur: number, o: ToneOptions = {}) {
  const { ctx } = e
  const osc = ctx.createOscillator()
  const wave = o.wave ?? 'pulse25'
  if (wave === 'pulse25' || wave === 'pulse12') osc.setPeriodicWave(e.waves[wave])
  else osc.type = wave
  osc.frequency.setValueAtTime(freq, start)
  if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, start + dur)
  const g = ctx.createGain()
  const vol = o.vol ?? 0.2
  const attack = o.attack ?? 0.004
  const hold = start + Math.max(attack, dur * (o.sustain ?? 0.6))
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(vol, start + attack)
  g.gain.setValueAtTime(vol, hold)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(g)
  g.connect(o.out ?? e.se)
  osc.start(start)
  osc.stop(start + dur + 0.02)
  return g
}

function noiseHit(e: Engine, start: number, dur: number, vol: number, filter: { type: BiquadFilterType; from: number; to?: number }, out?: AudioNode) {
  const { ctx } = e
  const src = ctx.createBufferSource()
  src.buffer = e.noise
  const f = ctx.createBiquadFilter()
  f.type = filter.type
  f.frequency.setValueAtTime(filter.from, start)
  if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, start + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, start)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  src.connect(f)
  f.connect(g)
  g.connect(out ?? e.se)
  src.start(start, Math.random() * 0.5)
  src.stop(start + dur + 0.02)
}

/** 音の高さの名前（C5 など）を順番に、間隔 step 秒で鳴らす */
function arpeggio(e: Engine, notes: string[], start: number, step: number, dur: number, o: ToneOptions = {}) {
  notes.forEach((n, i) => tone(e, noteFreq(n), start + i * step, dur, o))
}

/** キラキラ（高い音をランダムに少しずつ） */
function sparkle(e: Engine, start: number, count: number, spread: number, vol = 0.06) {
  for (let i = 0; i < count; i++) {
    const t = start + (i / count) * spread + Math.random() * 0.03
    tone(e, 1800 + Math.random() * 2200, t, 0.09, { wave: 'triangle', vol, sustain: 0.1 })
  }
}

// ---- 効果音 ----

type Recipe = (e: Engine, t: number) => (() => void) | void

const RECIPES: Record<SoundName, Recipe> = {
  // 画面のボタン（短く・小さく）
  tap: (e, t) => void tone(e, 1046, t, 0.05, { vol: 0.13, slideTo: 1400, wave: 'pulse25', sustain: 0.25 }),
  tab: (e, t) => void tone(e, 784, t, 0.05, { vol: 0.1, wave: 'triangle', sustain: 0.2 }),
  nav: (e, t) => {
    tone(e, 659, t, 0.05, { vol: 0.09, sustain: 0.3 })
    tone(e, 988, t + 0.045, 0.07, { vol: 0.09, sustain: 0.3 })
  },
  toggle: (e, t) => void tone(e, 523, t, 0.06, { vol: 0.1, slideTo: 880, wave: 'square', sustain: 0.2 }),
  // コインが増えた（ピロリン）
  coin: (e, t) => {
    tone(e, noteFreq('E6'), t, 0.06, { vol: 0.15, wave: 'pulse25', sustain: 0.8 })
    tone(e, noteFreq('A6'), t + 0.06, 0.3, { vol: 0.15, wave: 'pulse25', sustain: 0.2 })
  },
  // ガチャのカプセルが揺れる（途中で止められる）
  gachaShake: (e, t) => {
    const bus = e.ctx.createGain()
    bus.connect(e.se)
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.12
      noiseHit(e, at, 0.05, 0.12, { type: 'bandpass', from: 2400 + (i % 2) * 900 }, bus)
      tone(e, i % 2 ? 196 : 247, at, 0.06, { vol: 0.05, wave: 'triangle', out: bus, sustain: 0.3 })
    }
    // 開く直前に、音が上がっていく
    tone(e, 220, t + 0.6, 0.5, { vol: 0.05, slideTo: 880, wave: 'pulse25', out: bus, sustain: 0.9 })
    return () => {
      const now = e.ctx.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setValueAtTime(bus.gain.value, now)
      bus.gain.linearRampToValueAtTime(0, now + 0.05)
    }
  },
  // レア度ごとの結果（N → SSR の順に豪華にする）
  gachaN: (e, t) => arpeggio(e, ['C6', 'E6'], t, 0.08, 0.18, { vol: 0.12 }),
  gachaR: (e, t) => arpeggio(e, ['C5', 'E5', 'G5', 'C6'], t, 0.07, 0.2, { vol: 0.12 }),
  gachaSR: (e, t) => {
    arpeggio(e, ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], t, 0.06, 0.22, { vol: 0.12 })
    sparkle(e, t + 0.3, 8, 0.5)
  },
  gachaSSR: (e, t) => {
    arpeggio(e, ['G4', 'C5', 'E5', 'G5'], t, 0.09, 0.14, { vol: 0.13 })
    for (const n of ['C5', 'E5', 'G5', 'C6']) tone(e, noteFreq(n), t + 0.4, 0.9, { vol: 0.08, sustain: 0.6 })
    tone(e, noteFreq('C3'), t + 0.4, 0.9, { vol: 0.15, wave: 'triangle', sustain: 0.6 })
    sparkle(e, t + 0.45, 16, 0.9, 0.07)
  },
  // 着替えた（シュッ＋ポン）
  equip: (e, t) => {
    noiseHit(e, t, 0.16, 0.12, { type: 'bandpass', from: 800, to: 5000 })
    tone(e, 880, t + 0.12, 0.12, { vol: 0.1, wave: 'triangle', slideTo: 1320, sustain: 0.3 })
  },
  // 小さな成功（目標の設定・報酬の受け取りなど）
  success: (e, t) => arpeggio(e, ['E5', 'G5', 'C6'], t, 0.08, 0.2, { vol: 0.12 }),
  // 大きな成功（チェックイン・ガイドのおわり）
  fanfare: (e, t) => {
    arpeggio(e, ['C5', 'E5', 'G5'], t, 0.08, 0.1, { vol: 0.12 })
    tone(e, noteFreq('F5'), t + 0.26, 0.12, { vol: 0.12 })
    tone(e, noteFreq('A5'), t + 0.38, 0.12, { vol: 0.12 })
    tone(e, noteFreq('C6'), t + 0.52, 0.7, { vol: 0.13, sustain: 0.5 })
    for (const n of ['E5', 'G5']) tone(e, noteFreq(n), t + 0.52, 0.7, { vol: 0.06, wave: 'pulse12', sustain: 0.5 })
    for (const [n, at] of [['C3', 0], ['F3', 0.26], ['C3', 0.52]] as const) {
      tone(e, noteFreq(n), t + at, 0.24, { vol: 0.14, wave: 'triangle' })
    }
    sparkle(e, t + 0.56, 8, 0.5)
  },
  // AI の提案ができた（魔法っぽく）
  ai: (e, t) => {
    arpeggio(e, ['C6', 'D6', 'E6', 'G6', 'A6', 'C7'], t, 0.05, 0.16, { vol: 0.08, wave: 'triangle' })
    sparkle(e, t + 0.2, 10, 0.6)
  },
  friend: (e, t) => {
    tone(e, 523, t, 0.08, { vol: 0.11, slideTo: 784, sustain: 0.4 })
    tone(e, 784, t + 0.1, 0.16, { vol: 0.11, slideTo: 1046, sustain: 0.4 })
  },
  cheer: (e, t) => arpeggio(e, ['G5', 'C6', 'G5', 'E6'], t, 0.07, 0.1, { vol: 0.1, wave: 'pulse12' }),
  // うまくいかなかった（低く短く）
  error: (e, t) => {
    tone(e, 196, t, 0.1, { vol: 0.08, wave: 'square', sustain: 0.6 })
    tone(e, 147, t + 0.12, 0.18, { vol: 0.08, wave: 'square', sustain: 0.5 })
  },
  // 冒険のはじまり（キャラクター作成）
  start: (e, t) => {
    arpeggio(e, ['G4', 'C5', 'E5', 'G5', 'E5', 'G5'], t, 0.09, 0.12, { vol: 0.12 })
    tone(e, noteFreq('C6'), t + 0.54, 0.5, { vol: 0.13, sustain: 0.5 })
    tone(e, noteFreq('C3'), t + 0.54, 0.5, { vol: 0.14, wave: 'triangle' })
  },
  // スポットに着いた（ピンポン♪）
  arrive: (e, t) => {
    tone(e, noteFreq('G5'), t, 0.14, { vol: 0.12, wave: 'triangle', sustain: 0.4 })
    tone(e, noteFreq('C6'), t + 0.12, 0.14, { vol: 0.12, wave: 'triangle', sustain: 0.4 })
    tone(e, noteFreq('E6'), t + 0.24, 0.35, { vol: 0.12, wave: 'triangle', sustain: 0.3 })
    sparkle(e, t + 0.3, 5, 0.3, 0.05)
  },
  // 操作ガイドが次へ進んだ
  guide: (e, t) => {
    tone(e, noteFreq('E6'), t, 0.12, { vol: 0.07, wave: 'triangle', sustain: 0.2 })
    tone(e, noteFreq('A6'), t + 0.08, 0.2, { vol: 0.06, wave: 'triangle', sustain: 0.2 })
  },
}

/** 短い間に同じ音が重ならないようにする（ミリ秒） */
const MIN_GAP_MS: Partial<Record<SoundName, number>> = { coin: 120, tap: 60, tab: 60, nav: 60, toggle: 60, guide: 150, error: 300, gachaShake: 0 }

/** 効果音を鳴らす。戻り値を呼ぶと途中で止める（止められる音だけ） */
export function playSound(name: SoundName): () => void {
  const noop = () => undefined
  try {
    const s = soundSettings.get()
    if (!engine || !unlocked || s.muted || !s.se) return noop
    const now = performance.now()
    const gap = MIN_GAP_MS[name] ?? 40
    if (now - (lastPlayed.get(name) ?? -Infinity) < gap) return noop
    lastPlayed.set(name, now)
    return RECIPES[name](engine, engine.ctx.currentTime + 0.01) ?? noop
  } catch {
    return noop
  }
}

// ---- BGM ----

const LOOKAHEAD_S = 0.15
let bgmScene: BgmScene = 'town'
let bgmTimer: number | null = null
let bgmStep = 0
let bgmNextTime = 0
let bgmBus: GainNode | null = null

function scheduleBgm() {
  const e = engine
  if (!e || !bgmBus) return
  const track = BGM_TRACKS[bgmScene]
  const stepDur = 60 / track.bpm / 2
  // 地図の読み込みなどで画面が止まって予定より遅れたときは、遅れた音を飛ばす（まとめて鳴らすと大きな音になる）
  const now = e.ctx.currentTime
  if (bgmNextTime < now) {
    const missed = Math.ceil((now - bgmNextTime) / stepDur)
    bgmStep += missed
    bgmNextTime += missed * stepDur
  }
  while (bgmNextTime < e.ctx.currentTime + LOOKAHEAD_S) {
    const i = bgmStep % track.length
    for (const voice of track.voices) {
      const ev = voice.events.get(i)
      if (ev) tone(e, noteFreq(ev.note), bgmNextTime, ev.steps * stepDur * 0.95, { wave: voice.wave, vol: voice.vol, sustain: voice.sustain, out: bgmBus })
    }
    if (track.hats && i % 2 === 1) noiseHit(e, bgmNextTime, 0.03, 0.025, { type: 'highpass', from: 7000 }, bgmBus)
    bgmStep++
    bgmNextTime += stepDur
  }
}

function startBgm() {
  const e = engine
  if (!e || bgmTimer !== null) return
  bgmBus = e.ctx.createGain()
  bgmBus.gain.setValueAtTime(0, e.ctx.currentTime)
  bgmBus.gain.linearRampToValueAtTime(1, e.ctx.currentTime + 0.8)
  bgmBus.connect(e.bgm)
  bgmStep = 0
  bgmNextTime = e.ctx.currentTime + 0.1
  bgmTimer = window.setInterval(scheduleBgm, 40)
  scheduleBgm()
}

function stopBgm(fade = 0.3) {
  if (bgmTimer !== null) window.clearInterval(bgmTimer)
  bgmTimer = null
  const bus = bgmBus
  bgmBus = null
  if (engine && bus) {
    const now = engine.ctx.currentTime
    bus.gain.cancelScheduledValues(now)
    bus.gain.setValueAtTime(bus.gain.value, now)
    bus.gain.linearRampToValueAtTime(0, now + fade)
    window.setTimeout(() => bus.disconnect(), (fade + LOOKAHEAD_S + 0.2) * 1000)
  }
}

function syncBgm() {
  try {
    const s = soundSettings.get()
    const shouldPlay = !!engine && unlocked && s.bgm && !s.muted && document.visibilityState === 'visible'
    if (shouldPlay && bgmTimer === null) startBgm()
    if (!shouldPlay && bgmTimer !== null) stopBgm()
  } catch {
    // BGM が鳴らなくても、アプリはそのまま使える
  }
}

/** 画面に合わせて BGM を切り替える（冒険の画面とそれ以外） */
export function setBgmScene(scene: BgmScene) {
  if (scene === bgmScene) return
  bgmScene = scene
  if (bgmTimer !== null) {
    stopBgm(0.4)
    window.setTimeout(syncBgm, 450)
  }
}

// ---- 準備 ----

/** タップの中で音の準備をする（iPhone は、さわった操作の中でないと音を出せない） */
function unlock() {
  try {
    engine ??= createEngine()
    if (!engine) return
    const { ctx } = engine
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined)
    if (!unlocked) {
      // 無音を 1 回鳴らして、iPhone の音の制限を外す
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(1, 1, 22050)
      src.connect(ctx.destination)
      src.start(0)
      unlocked = true
    }
    syncBgm()
  } catch {
    // 音が使えない環境
  }
}

let initialized = false

/** アプリの起動時に 1 回呼ぶ */
export function initSound() {
  if (initialized || typeof window === 'undefined' || !audioContextCtor()) return
  initialized = true
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown'] as const) {
    window.addEventListener(type, unlock, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (!engine) return
    if (document.visibilityState === 'hidden') {
      stopBgm(0.05)
      void engine.ctx.suspend().catch(() => undefined)
    } else if (unlocked) {
      void engine.ctx.resume().catch(() => undefined)
      syncBgm()
    }
  })
  soundSettings.subscribe(() => {
    if (engine) applySettings(engine)
    syncBgm()
  })
}
