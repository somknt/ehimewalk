// 冒険の地図の絞り込み（ランク・訪問・報酬・分類・市町・名前）
import { useId, type ReactNode } from 'react'
import { TierMikans } from '../../components/TierMikans'
import { SPOTS } from '../../data/spots'
import { CATEGORY_FILTERS, REGIONS } from '../../domain/spotCategories'
import type { SpotTier } from '../../domain/types'
import { EMPTY_FILTER, type SpotFilterState, type TierFilter, type VisitFilter } from './spotFilter'

const MUNICIPALITIES = (() => {
  const seen = new Map<string, { code: string; name: string; region: string }>()
  for (const spot of SPOTS) if (!seen.has(spot.municipalityCode)) seen.set(spot.municipalityCode, { code: spot.municipalityCode, name: spot.municipality, region: spot.region ?? '' })
  return [...seen.values()].sort((a, b) => a.code.localeCompare(b.code))
})()

const TIER_OPTIONS: { id: TierFilter; label: string; tier?: SpotTier }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'small', label: '小', tier: 'small' },
  { id: 'medium', label: '中', tier: 'medium' },
  { id: 'large', label: '大', tier: 'large' },
]
const VISIT_OPTIONS: { id: VisitFilter; label: string }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'unvisited', label: '未訪問' },
  { id: 'visited', label: '訪問済み' },
  { id: 'claimable', label: '報酬獲得可能' },
]

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-9 rounded-full border-2 px-3 text-sm font-bold ${selected ? 'border-ink bg-mikan-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]' : 'border-ink/40 bg-white'}`}
    >
      {children}
    </button>
  )
}

export function SpotFilterPanel({
  value,
  onChange,
  onClose,
  resultCount,
}: {
  value: SpotFilterState
  onChange: (next: SpotFilterState) => void
  onClose: () => void
  resultCount: number
}) {
  const searchId = useId()
  const muniId = useId()
  const set = (patch: Partial<SpotFilterState>) => onChange({ ...value, ...patch })
  return (
    <section
      aria-label="スポットの絞り込み"
      className="absolute inset-x-2 top-2 z-[700] mx-auto max-h-[72%] max-w-md overflow-y-auto rounded-2xl border-[3px] border-ink bg-white p-3 shadow-[0_4px_0_0_var(--color-ink)]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-pixel text-lg">絞り込み</h2>
        <button type="button" onClick={onClose} className="min-h-9 rounded-lg px-3 font-bold text-ink-soft">
          閉じる
        </button>
      </div>
      <label htmlFor={searchId} className="mt-2 block text-sm font-bold">
        スポット名で探す
      </label>
      <input
        id={searchId}
        type="search"
        value={value.query}
        onChange={(e) => set({ query: e.target.value })}
        placeholder="例：城、温泉、道の駅"
        className="mt-1 w-full rounded-lg border-2 border-ink/40 px-3 py-2"
      />
      <p className="mt-3 text-sm font-bold">ランク</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {TIER_OPTIONS.map((o) => (
          <Chip key={o.id} selected={value.tier === o.id} onClick={() => set({ tier: o.id })}>
            <span className="inline-flex items-center gap-1">
              {o.tier && <TierMikans tier={o.tier} size={14} />}
              <span aria-hidden={o.tier ? true : undefined}>{o.label}</span>
            </span>
          </Chip>
        ))}
      </div>
      <p className="mt-3 text-sm font-bold">訪問・報酬</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {VISIT_OPTIONS.map((o) => (
          <Chip key={o.id} selected={value.visit === o.id} onClick={() => set({ visit: o.id })}>
            {o.label}
          </Chip>
        ))}
      </div>
      <p className="mt-3 text-sm font-bold">種類</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        <Chip selected={value.category === null} onClick={() => set({ category: null })}>
          すべて
        </Chip>
        {CATEGORY_FILTERS.map((c) => (
          <Chip key={c.id} selected={value.category === c.id} onClick={() => set({ category: c.id })}>
            {c.label}
          </Chip>
        ))}
      </div>
      <label htmlFor={muniId} className="mt-3 block text-sm font-bold">
        市町
      </label>
      <select
        id={muniId}
        value={value.municipalityCode ?? ''}
        onChange={(e) => set({ municipalityCode: e.target.value || null })}
        className="mt-1 min-h-11 w-full rounded-lg border-2 border-ink/40 bg-white px-2"
      >
        <option value="">愛媛県のすべての市町</option>
        {REGIONS.map((region) => (
          <optgroup key={region} label={region}>
            {MUNICIPALITIES.filter((m) => m.region === region).map((m) => (
              <option key={m.code} value={m.code}>
                {m.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm">中・大スポット {resultCount} か所</p>
        <button type="button" onClick={() => onChange(EMPTY_FILTER)} className="min-h-9 rounded-lg px-3 font-bold text-seto-700 underline">
          条件をクリア
        </button>
      </div>
    </section>
  )
}
