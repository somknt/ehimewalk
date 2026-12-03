import { useId, useMemo } from 'react'
import { PixelArt } from '../../components/PixelArt'
import { getItem } from '../../data/items'
import type { Character } from '../../domain/types'
import { buildCharacterLayers } from '../character/characterLayers'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../character/sprites'

// メーターの座標（SVG の viewBox）。下が開いた C の形の輪（270 度）
const W = 300
const H = 262
const CX = 150
const CY = 150
const R = 118
const STROKE = 26
const rad = (deg: number) => (deg * Math.PI) / 180
const START = { x: CX + R * Math.cos(rad(135)), y: CY + R * Math.sin(rad(135)) }
const END = { x: CX + R * Math.cos(rad(45)), y: CY + R * Math.sin(rad(45)) }
/** 左下から上を通って右下までの輪 */
const ARC = `M ${START.x.toFixed(2)} ${START.y.toFixed(2)} A ${R} ${R} 0 1 1 ${END.x.toFixed(2)} ${END.y.toFixed(2)}`

/** へた（輪の上の真ん中）。5 つの角の星を横につぶした形 */
function calyxPoints(cx: number, cy: number, outer: number, inner: number, squash: number): string {
  const points: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    points.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a) * squash).toFixed(1)}`)
  }
  return points.join(' ')
}

// キャラクターを置く場所（viewBox の単位）。輪の内側の下、C の開いたところに足元が来る
const CHAR_BOTTOM = 252
const CHAR_HEIGHT = 96
const DOT = CHAR_HEIGHT / CHARACTER_HEIGHT
const CHAR_WIDTH = CHARACTER_WIDTH * DOT
const pct = (value: number, total: number) => `${(value / total) * 100}%`

/** メーターの中に立つキャラクター（背景なし）。ペットを連れていれば横に出す */
function MeterCharacter({ character }: { character: Character }) {
  const layers = useMemo(() => buildCharacterLayers(character), [character])
  const pet = getItem(character.equipped.pet)
  const petSize = 8 * DOT * 0.65
  return (
    <>
      <PixelArt
        width={CHARACTER_WIDTH}
        height={CHARACTER_HEIGHT}
        layers={layers}
        label={`${character.name}`}
        className="absolute motion-safe:animate-bob"
        style={{ width: pct(CHAR_WIDTH, W), height: pct(CHAR_HEIGHT, H), left: pct(CX - CHAR_WIDTH / 2, W), top: pct(CHAR_BOTTOM - CHAR_HEIGHT, H) }}
      />
      {pet?.visual.kind === 'pet' && (
        <PixelArt
          width={8}
          height={8}
          layers={[pet.visual.sprite]}
          label={`ペット：${pet.name}`}
          className="absolute motion-safe:animate-bob"
          style={{
            width: pct(petSize, W),
            height: pct(petSize, H),
            left: pct(CX + CHAR_WIDTH / 2 - DOT, W),
            top: pct(CHAR_BOTTOM - petSize, H),
          }}
        />
      )}
    </>
  )
}

/**
 * ホームの今日の歩数のメーター。下が開いた C の形の輪を、みかんの皮の色とつぶつぶ、上のへたと葉で、みかんらしくした。
 * 輪の色の付いたところが達成率（目標を超えたら満タン）。中に今日の歩数・達成率と、自分のキャラクター（ペットも）。
 * 置かれた場所の幅と高さの両方に収まる大きさになる（ホームはスクロールしないため）
 */
export function MikanMeter({
  steps,
  goal,
  character,
  demoAddedSteps = 0,
}: {
  steps: number
  goal: number
  character: Character
  demoAddedSteps?: number
}) {
  const id = useId()
  const rate = goal > 0 ? steps / goal : 0
  const shown = Math.min(1, Math.max(0, rate))
  const percent = Math.round(rate * 100)
  const reached = rate >= 1

  return (
    // 外側：置かれた場所の大きさを測る。内側：幅と高さの両方に収まる、縦横比を保った大きさ
    <div className="flex size-full items-center justify-center" style={{ containerType: 'size' }}>
      <div
        role="progressbar"
        aria-label="今日の歩数と目標の達成率"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, percent)}
        aria-valuetext={`${steps.toLocaleString('ja-JP')}歩、目標${goal.toLocaleString('ja-JP')}歩の${percent}%`}
        className="relative"
        style={{ width: `min(100cqw, calc(100cqh * ${W / H}))`, aspectRatio: `${W} / ${H}`, containerType: 'inline-size' }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-peel`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffbb47" />
              <stop offset="60%" stopColor="#f39800" />
              <stop offset="100%" stopColor="#e07f00" />
            </linearGradient>
          </defs>
          {/* 輪のふち（墨） */}
          <path d={ARC} fill="none" stroke="var(--color-ink)" strokeWidth={STROKE + 7} strokeLinecap="round" />
          {/* まだのところ（うすいみかん色） */}
          <path d={ARC} fill="none" stroke="#ffe8c2" strokeWidth={STROKE} strokeLinecap="round" />
          {/* 達成したところ（みかんの皮） */}
          {shown > 0 && (
            <path
              d={ARC}
              fill="none"
              stroke={`url(#${id}-peel)`}
              strokeWidth={STROKE}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${shown * 100} 100`}
              className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-700"
            />
          )}
          {/* 皮のつぶつぶと、つや */}
          <path d={ARC} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0.1 9" />
          <path
            d={`M ${CX - 92} ${CY - 70} A ${R - 6} ${R - 6} 0 0 1 ${CX - 40} ${CY - 108}`}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.55}
            strokeWidth={4}
            strokeLinecap="round"
          />
          {/* へた・軸・葉（輪の上の真ん中） */}
          <path d={`M ${CX} 22 C ${CX + 1} 14, ${CX + 4} 8, ${CX + 10} 3`} fill="none" stroke="var(--color-ink)" strokeWidth={7} strokeLinecap="round" />
          <path d={`M ${CX} 22 C ${CX + 1} 14, ${CX + 4} 8, ${CX + 10} 3`} fill="none" stroke="#6b8e23" strokeWidth={3.5} strokeLinecap="round" />
          <path
            d={`M ${CX + 11} 7 C ${CX + 28} -10, ${CX + 56} -8, ${CX + 68} 2 C ${CX + 54} 18, ${CX + 28} 22, ${CX + 11} 7 Z`}
            fill="#4caf50"
            stroke="var(--color-ink)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d={`M ${CX + 16} 7 C ${CX + 32} 3, ${CX + 48} 1, ${CX + 62} 2`} fill="none" stroke="#2e7031" strokeWidth={2} strokeLinecap="round" />
          <polygon points={calyxPoints(CX, CY - R + 2, 26, 11, 0.6)} fill="#3b8f3f" stroke="var(--color-ink)" strokeWidth={3} strokeLinejoin="round" />
          <circle cx={CX} cy={CY - R + 2} r={4} fill="#2e7031" stroke="var(--color-ink)" strokeWidth={2} />
        </svg>

        {/* 輪の中：歩数・達成率 */}
        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: pct(62, H) }}>
          <p className="font-pixel leading-none whitespace-nowrap text-ink">
            <span style={{ fontSize: '14cqw' }}>{steps.toLocaleString('ja-JP')}</span>
            <span className="ml-1" style={{ fontSize: '6cqw' }}>
              歩
            </span>
          </p>
          <p className="mt-[1.5cqw] font-bold whitespace-nowrap text-mikan-700" style={{ fontSize: '5.2cqw' }}>
            {reached ? `達成率：${percent}%　目標達成！` : `達成率：${percent}%`}
          </p>
          {demoAddedSteps > 0 && (
            <p className="mt-[1cqw] rounded-full bg-seto-50 px-2 font-bold whitespace-nowrap text-seto-700" style={{ fontSize: '3.4cqw' }}>
              うちデモ操作 {demoAddedSteps.toLocaleString('ja-JP')} 歩
            </p>
          )}
        </div>
        <MeterCharacter character={character} />
      </div>
    </div>
  )
}
