// スポットの段階のしるし：みかんの数（小 1 個・中 2 個・大 3 個）
import { SPOT_TIERS, TIER_MIKANS, TIER_STYLES, tierMikanLabel } from '../domain/spotTiers'
import type { SpotTier } from '../domain/types'
import { MIKAN_ART } from './icons'
import { PixelArt } from './PixelArt'

/** みかんを段階の数だけ並べる（読み上げは「大スポット（みかん3個）」） */
export function TierMikans({ tier, size = 14 }: { tier: SpotTier; size?: number }) {
  return (
    <span role="img" aria-label={tierMikanLabel(tier)} className="inline-flex shrink-0 items-center">
      {Array.from({ length: TIER_MIKANS[tier] }, (_, i) => (
        <PixelArt key={i} width={8} height={8} layers={[MIKAN_ART]} style={{ width: size, height: size, marginLeft: i === 0 ? 0 : -2 }} />
      ))}
    </span>
  )
}

/** 段階のバッジ（みかん＋「大スポット」など）。short なら「大」「中」「小」だけ */
export function TierBadge({ tier, short = false, className = '' }: { tier: SpotTier; short?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-2 px-1.5 py-px text-xs font-bold whitespace-nowrap ${TIER_STYLES[tier].badge} ${className}`}
    >
      <TierMikans tier={tier} size={short ? 11 : 13} />
      <span aria-hidden="true">{short ? SPOT_TIERS[tier].label.slice(0, 1) : SPOT_TIERS[tier].label}</span>
    </span>
  )
}
