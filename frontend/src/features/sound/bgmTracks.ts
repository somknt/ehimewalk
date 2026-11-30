// BGM の曲（このアプリのために作った短いループ）。1 ステップ = 8 分音符
export type BgmScene = 'town' | 'adventure'

type Wave = OscillatorType | 'pulse25' | 'pulse12'

/** [音の高さ（休みは null）, 長さ（ステップ）] を並べて書く */
type Phrase = readonly (readonly [string | null, number])[]

export interface BgmVoice {
  wave: Wave
  vol: number
  sustain: number
  /** ステップ番号 → 鳴らす音 */
  events: Map<number, { note: string; steps: number }>
}

export interface BgmTrack {
  bpm: number
  length: number
  voices: BgmVoice[]
  hats: boolean
}

const NOTE_INDEX: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }

/** 「C5」「F#4」などを周波数（Hz）にする */
export function noteFreq(note: string): number {
  const m = /^([A-G]#?)(-?\d)$/.exec(note)
  if (!m) return 440
  const midi = (Number(m[2]) + 1) * 12 + NOTE_INDEX[m[1]]
  return 440 * 2 ** ((midi - 69) / 12)
}

function voice(phrase: Phrase, wave: Wave, vol: number, sustain: number): { voice: BgmVoice; length: number } {
  const events = new Map<number, { note: string; steps: number }>()
  let at = 0
  for (const [note, steps] of phrase) {
    if (note) events.set(at, { note, steps })
    at += steps
  }
  return { voice: { wave, vol, sustain, events }, length: at }
}

/** 1 小節 = ルート・5度・オクターブ・5度（4 分音符） */
const bassBar = (root: string, fifth: string, octave: string): Phrase => [
  [root, 2],
  [fifth, 2],
  [octave, 2],
  [fifth, 2],
]

function track(bpm: number, hats: boolean, parts: { phrase: Phrase; wave: Wave; vol: number; sustain: number }[]): BgmTrack {
  const built = parts.map((p) => voice(p.phrase, p.wave, p.vol, p.sustain))
  return { bpm, hats, length: Math.max(...built.map((b) => b.length)), voices: built.map((b) => b.voice) }
}

// ホーム・ガチャ・フレンドなど：のんびりした町の曲（ハ長調）
const TOWN_MELODY: Phrase = [
  ['E5', 2], ['G5', 2], ['C6', 2], ['G5', 2],
  ['A5', 2], ['G5', 2], ['E5', 4],
  ['F5', 2], ['A5', 2], ['D6', 2], ['C6', 2],
  ['B5', 2], ['G5', 2], ['D5', 4],
  ['E5', 2], ['G5', 2], ['C6', 2], ['E6', 2],
  ['D6', 2], ['C6', 2], ['A5', 4],
  ['F5', 2], ['E5', 2], ['D5', 2], ['G5', 2],
  ['C5', 6], [null, 2],
]
const TOWN_BASS: Phrase = [
  ...bassBar('C3', 'G3', 'C4'),
  ...bassBar('A2', 'E3', 'A3'),
  ...bassBar('F2', 'C3', 'F3'),
  ...bassBar('G2', 'D3', 'G3'),
  ...bassBar('C3', 'G3', 'C4'),
  ...bassBar('A2', 'E3', 'A3'),
  ['F2', 2], ['C3', 2], ['G2', 2], ['D3', 2],
  ['C3', 2], ['G3', 2], ['C3', 4],
]

// 冒険の画面：歩きたくなる明るい曲（ト長調）
const ADVENTURE_MELODY: Phrase = [
  ['G5', 1], ['A5', 1], ['B5', 2], ['D6', 2], ['B5', 2],
  ['C6', 2], ['B5', 2], ['A5', 4],
  ['E5', 1], ['F#5', 1], ['G5', 2], ['B5', 2], ['G5', 2],
  ['A5', 6], [null, 2],
  ['G5', 1], ['A5', 1], ['B5', 2], ['D6', 2], ['G6', 2],
  ['F#6', 2], ['E6', 2], ['D6', 4],
  ['C6', 2], ['B5', 2], ['A5', 2], ['F#5', 2],
  ['G5', 6], [null, 2],
]
const ADVENTURE_BASS: Phrase = [
  ...bassBar('G2', 'D3', 'G3'),
  ...bassBar('C3', 'G3', 'C4'),
  ...bassBar('E2', 'B2', 'E3'),
  ...bassBar('D3', 'A3', 'D4'),
  ...bassBar('G2', 'D3', 'G3'),
  ...bassBar('D3', 'A3', 'D4'),
  ['C3', 2], ['G3', 2], ['D3', 2], ['A3', 2],
  ['G2', 2], ['D3', 2], ['G2', 4],
]

export const BGM_TRACKS: Record<BgmScene, BgmTrack> = {
  town: track(108, false, [
    { phrase: TOWN_MELODY, wave: 'pulse25', vol: 0.035, sustain: 0.5 },
    { phrase: TOWN_BASS, wave: 'triangle', vol: 0.075, sustain: 0.7 },
  ]),
  adventure: track(132, true, [
    { phrase: ADVENTURE_MELODY, wave: 'pulse12', vol: 0.035, sustain: 0.55 },
    { phrase: ADVENTURE_BASS, wave: 'triangle', vol: 0.075, sustain: 0.6 },
  ]),
}
