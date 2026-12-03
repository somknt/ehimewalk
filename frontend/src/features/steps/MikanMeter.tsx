import { useId } from 'react'

/** みかんの形のメーターの大きさ（SVG の座標） */
const W = 260
const H = 272
const CX = 130
const CY = 150
const RING_R = 86
const RING = 2 * Math.PI * RING_R

/** みかんのへた（上の真ん中）。5 つの角の星を横につぶした形 */
function calyxPoints(cx: number, cy: number, outer: number, inner: number, squash: number): string {
  const points: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    points.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a) * squash).toFixed(1)}`)
  }
  return points.join(' ')
}

/** みかんの皮のつぶつぶ（決まった位置） */
const DIMPLES: [number, number][] = [
  [62, 112], [78, 92], [196, 104], [210, 132], [52, 168], [214, 186], [74, 214], [188, 222], [104, 238], [160, 240], [44, 140], [222, 158],
]

/**
 * ホームの、みかんの形をした今日の歩数のメーター。
 * まわりの白い輪が達成率（目標を超えたら満タン）。中に今日の歩数と達成率を出す
 */
export function MikanMeter({ steps, goal, demoAddedSteps = 0 }: { steps: number; goal: number; demoAddedSteps?: number }) {
  const id = useId()
  const rate = goal > 0 ? steps / goal : 0
  const shown = Math.min(1, Math.max(0, rate))
  const percent = Math.round(rate * 100)
  const reached = rate >= 1
  const remaining = Math.max(0, goal - steps)

  return (
    <div
      role="progressbar"
      aria-label="今日の歩数と目標の達成率"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, percent)}
      aria-valuetext={`${steps.toLocaleString('ja-JP')}歩、目標${goal.toLocaleString('ja-JP')}歩の${percent}%`}
      className="relative mx-auto w-full max-w-[19rem]"
      style={{ aspectRatio: `${W} / ${H}` }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-peel`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#ffcf6e" />
            <stop offset="55%" stopColor="#f9a61f" />
            <stop offset="100%" stopColor="#e07f00" />
          </radialGradient>
        </defs>
        {/* 実 */}
        <ellipse cx={CX} cy={CY} rx={120} ry={112} fill={`url(#${id}-peel)`} stroke="var(--color-ink)" strokeWidth={4} />
        {DIMPLES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={2.2} fill="#fff" opacity={0.35} />
        ))}
        {/* つや */}
        <ellipse cx={84} cy={86} rx={20} ry={10} fill="#fff" opacity={0.35} transform="rotate(-30 84 86)" />
        {/* 達成率の輪 */}
        <circle cx={CX} cy={CY} r={RING_R} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={16} />
        {shown > 0 && (
          <circle
            cx={CX}
            cy={CY}
            r={RING_R}
            fill="none"
            stroke={reached ? '#d4eed5' : '#fff'}
            strokeWidth={16}
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - shown)}
            transform={`rotate(-90 ${CX} ${CY})`}
            className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700"
          />
        )}
        {/* へた・軸・葉 */}
        <path d="M130 40 C 131 30, 134 22, 140 16" fill="none" stroke="var(--color-ink)" strokeWidth={7} strokeLinecap="round" />
        <path d="M130 40 C 131 30, 134 22, 140 16" fill="none" stroke="#6b8e23" strokeWidth={3.5} strokeLinecap="round" />
        <path
          d="M141 20 C 158 2, 186 4, 198 14 C 184 30, 158 34, 141 20 Z"
          fill="#4caf50"
          stroke="var(--color-ink)"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <path d="M146 20 C 162 16, 178 14, 192 14" fill="none" stroke="#2e7031" strokeWidth={2} strokeLinecap="round" />
        <polygon points={calyxPoints(CX, 42, 26, 11, 0.55)} fill="#3b8f3f" stroke="var(--color-ink)" strokeWidth={3} strokeLinejoin="round" />
        <circle cx={CX} cy={42} r={4} fill="#2e7031" stroke="var(--color-ink)" strokeWidth={2} />
      </svg>

      {/* 中の文字 */}
      <div className="absolute inset-x-0 flex flex-col items-center text-white" style={{ top: `${((CY - 58) / H) * 100}%` }}>
        <p className="font-pixel leading-none whitespace-nowrap [text-shadow:2px_2px_0_var(--color-ink)]">
          <span className="text-[2.6rem] min-[380px]:text-5xl">{steps.toLocaleString('ja-JP')}</span>
          <span className="ml-1 text-xl">歩</span>
        </p>
        <p className="mt-2 font-pixel text-lg [text-shadow:1px_1px_0_var(--color-ink)]">達成率：{percent}%</p>
        <p className="mt-1 text-xs font-bold [text-shadow:1px_1px_0_var(--color-ink)]">
          {reached ? `目標 ${goal.toLocaleString('ja-JP')} 歩を達成！` : `目標まで あと ${remaining.toLocaleString('ja-JP')} 歩`}
        </p>
        {demoAddedSteps > 0 && (
          <p className="mt-1 rounded-full bg-white/85 px-2 text-[11px] font-bold text-seto-700">
            うちデモ操作 {demoAddedSteps.toLocaleString('ja-JP')} 歩
          </p>
        )}
      </div>
    </div>
  )
}
