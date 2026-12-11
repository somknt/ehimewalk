import { useMemo, type CSSProperties } from 'react'
import { toRuns } from '../../components/pixelSvg'
import type { Character } from '../../domain/types'
import { buildCharacterScene } from './characterScene'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from './sprites'

/** キャラクター（背景・ペットなし）。座標は 16 × 22 で、style で表示の大きさを決める */
export function CharacterSprite({
  character,
  className,
  style,
  label,
}: {
  character: Character
  className?: string
  style?: CSSProperties
  /** 読み上げ用の説明。省略すると装飾扱い */
  label?: string
}) {
  const scene = useMemo(() => buildCharacterScene(character), [character])
  return (
    <svg
      viewBox={`0 0 ${CHARACTER_WIDTH} ${CHARACTER_HEIGHT}`}
      shapeRendering="crispEdges"
      // 兜の角など、上にはみ出す装備の絵も見せる
      overflow="visible"
      className={className}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {scene.map((l, i) =>
        l.kind === 'image' ? (
          <image
            key={i}
            href={l.href}
            x={l.x}
            y={l.y}
            width={l.width}
            height={l.height}
            preserveAspectRatio="none"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <g key={i} transform={`matrix(${l.a} 0 0 ${l.d} ${l.e} ${l.f})`}>
            {toRuns(l.layer).map((r, j) => (
              <rect key={j} x={r.x} y={r.y} width={r.width} height={1} fill={r.color} />
            ))}
          </g>
        ),
      )}
    </svg>
  )
}
