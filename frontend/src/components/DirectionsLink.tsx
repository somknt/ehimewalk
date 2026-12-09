// 「Google マップで道案内」のリンク。押すと Google マップ（アプリがあればアプリ）で、行き先までの徒歩の道案内を開く。
// URL と文言は domain/directions.ts（地図の吹き出しでも同じものを使う）
import { DIRECTIONS_LABEL, directionsAriaLabel, directionsUrl } from '../domain/directions'
import type { LatLng } from '../domain/geo'

export function DirectionsLink({
  destination,
  name,
  short = false,
  className = '',
}: {
  destination: LatLng
  /** 行き先の名前（読み上げに使う） */
  name: string
  /** 狭い場所では「道案内」とだけ出す */
  short?: boolean
  className?: string
}) {
  return (
    <a
      href={directionsUrl(destination)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={directionsAriaLabel(name)}
      className={`rpg-button inline-flex items-center justify-center ${className}`}
    >
      {short ? '道案内' : DIRECTIONS_LABEL}
    </a>
  )
}
