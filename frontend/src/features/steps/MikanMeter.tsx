import { useId, useMemo } from 'react'
import { PixelArt } from '../../components/PixelArt'
import { getItem } from '../../data/items'
import type { Character } from '../../domain/types'
import { buildCharacterLayers } from '../character/characterLayers'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../character/sprites'

// メーターの座標（SVG の viewBox）。下が開いた C の形の輪（270 度）を、みかんのシルエットの形にする
const W = 300
const H = 262
const CX = 150
const CY = 150
/** みかんは少し横に広い */
const RX = 124
const RY = 112
/** 上の真ん中の、へたのところのくぼみ（深さと広がり） */
const DIP_DEPTH = 11
const DIP_WIDTH_DEG = 16
const STROKE = 26
const rad = (deg: number) => (deg * Math.PI) / 180

/** みかんの輪郭の上の点（角度は右が 0 度・下が 90 度・上が 270 度） */
function outline(deg: number, inset = 0): { x: number; y: number } {
  const dip = DIP_DEPTH * Math.exp(-(((deg - 270) / DIP_WIDTH_DEG) ** 2))
  const k = 1 - (dip + inset) / RY
  return { x: CX + (RX - inset) * k * Math.cos(rad(deg)), y: CY + (RY - inset) * k * Math.sin(rad(deg)) }
}
/** from から to 度まで、1 度ごとの点でつないだ線 */
function outlinePath(from: number, to: number, inset = 0): string {
  const parts: string[] = []
  for (let deg = from; deg <= to; deg += 1) {
    const p = outline(deg, inset)
    parts.push(`${parts.length === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
  }
  return parts.join(' ')
}
/** 左下（135 度）から上を通って右下（405 度 = 45 度）までの輪 */
const ARC = outlinePath(135, 405)
/** 皮のつや（左上） */
const SHINE = outlinePath(200, 236, -6)
/** 葉の付け根：くぼみのいちばん下の、輪の外側のふち */
const TOP = outline(270)
const LEAF_X = TOP.x
const LEAF_Y = TOP.y - STROKE / 2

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
 * ホームの今日の歩数のメーター。下が開いた C の形の輪を、みかんのシルエット（少し横に広く、上の真ん中が少しくぼむ）にし、
 * 皮の色とつぶつぶ、上の葉っぱ 1 枚で、みかんらしくした。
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
          <path d={ARC} fill="none" stroke="var(--color-ink)" strokeWidth={STROKE + 7} strokeLinecap="round" strokeLinejoin="round" />
          {/* まだのところ（うすいみかん色） */}
          <path d={ARC} fill="none" stroke="#ffe8c2" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
          {/* 達成したところ（みかんの皮） */}
          {shown > 0 && (
            <path
              d={ARC}
              fill="none"
              stroke={`url(#${id}-peel)`}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              strokeDasharray={`${shown * 100} 100`}
              className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-700"
            />
          )}
          {/* 皮のつぶつぶと、つや */}
          <path d={ARC} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0.1 9" />
          <path d={SHINE} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" />
          {/* 葉っぱ 1 枚（くぼみのところから右上へ）。へた・軸は付けない */}
          <path
            d={`M ${LEAF_X} ${LEAF_Y} C ${LEAF_X + 12} ${LEAF_Y - 22}, ${LEAF_X + 40} ${LEAF_Y - 27}, ${LEAF_X + 58} ${LEAF_Y - 19} C ${LEAF_X + 46} ${LEAF_Y - 2}, ${LEAF_X + 18} ${LEAF_Y + 3}, ${LEAF_X} ${LEAF_Y} Z`}
            fill="#4caf50"
            stroke="var(--color-ink)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path
            d={`M ${LEAF_X + 4} ${LEAF_Y - 3} C ${LEAF_X + 18} ${LEAF_Y - 12}, ${LEAF_X + 36} ${LEAF_Y - 17}, ${LEAF_X + 52} ${LEAF_Y - 18}`}
            fill="none"
            stroke="#2e7031"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>

        {/* 輪の中：歩数・達成率 */}
        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: pct(70, H) }}>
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
              うちテストで追加 {demoAddedSteps.toLocaleString('ja-JP')} 歩
            </p>
          )}
        </div>
        <MeterCharacter character={character} />
      </div>
    </div>
  )
}
