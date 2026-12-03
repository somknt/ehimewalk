// 冒険の地図の絞り込みの条件と判定（画面は SpotFilters.tsx）
import type { SmallSpot, SpotStatus } from '../../api'
import { matchesCategoryFilter, spotCategory, type CategoryFilterId } from '../../domain/spotCategories'
import type { TouristSpot } from '../../domain/types'

export type TierFilter = 'all' | 'large' | 'medium' | 'small'
export type VisitFilter = 'all' | 'unvisited' | 'visited' | 'claimable'

export interface SpotFilterState {
  tier: TierFilter
  visit: VisitFilter
  category: CategoryFilterId | null
  municipalityCode: string | null
  query: string
}

export const EMPTY_FILTER: SpotFilterState = { tier: 'all', visit: 'all', category: null, municipalityCode: null, query: '' }

export function activeFilterCount(f: SpotFilterState): number {
  return [f.tier !== 'all', f.visit !== 'all', f.category !== null, f.municipalityCode !== null, f.query.trim() !== ''].filter(Boolean).length
}

/** 名前の検索（ひらがな・カタカナ・全角半角の違いをならす） */
function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s/g, '')
}

export function filterSpots(
  spots: readonly TouristSpot[],
  f: SpotFilterState,
  visitedIds: ReadonlySet<string>,
  statuses: ReadonlyMap<string, SpotStatus> | null,
): TouristSpot[] {
  if (f.tier === 'small') return []
  const q = normalize(f.query.trim())
  return spots.filter((spot) => {
    if (f.tier !== 'all' && spot.tier !== f.tier) return false
    if (f.visit === 'visited' && !visitedIds.has(spot.spotId)) return false
    if (f.visit === 'unvisited' && visitedIds.has(spot.spotId)) return false
    // 報酬獲得可能：未訪問のスポットは必ず受け取れる。訪問済みはサーバーの状況で決める（分からなければ出さない）
    if (f.visit === 'claimable' && visitedIds.has(spot.spotId) && statuses?.get(spot.spotId)?.claimable !== true) return false
    if (f.category && !matchesCategoryFilter(spotCategory(spot), f.category)) return false
    if (f.municipalityCode && spot.municipalityCode !== f.municipalityCode) return false
    if (q && !normalize(`${spot.name}${spot.municipality}`).includes(q)) return false
    return true
  })
}

/** 小スポット（お店のデータ）の分類（日本語）を、フィルターのまとまりに当てはめる */
const SMALL_CATEGORY_FILTER: Record<string, CategoryFilterId> = {
  コンビニ: 'convenience',
  飲食店: 'food',
  カフェ: 'food',
  ファストフード: 'food',
  パン屋: 'food',
  お菓子屋: 'food',
  アイス屋: 'food',
  公園: 'park',
  神社: 'worship',
  寺院: 'worship',
  '神社・寺院': 'worship',
  図書館: 'culture',
  '石碑・記念碑': 'culture',
  '銅像・アート': 'culture',
}

export function filterSmallSpots(
  spots: readonly SmallSpot[],
  f: SpotFilterState,
  claimedIds: ReadonlySet<string>,
): SmallSpot[] {
  if (f.tier === 'large' || f.tier === 'medium' || f.visit === 'visited') return []
  const q = normalize(f.query.trim())
  return spots.filter((spot) => {
    if ((f.visit === 'claimable' || f.visit === 'unvisited') && claimedIds.has(spot.osmId)) return false
    if (f.category) {
      // 分類のコードがあればそれで（郵便局・駅などは、どのまとまりにも入らない）。古い形のデータは日本語の分類から
      const ok = spot.categoryCode
        ? matchesCategoryFilter(spot.categoryCode, f.category)
        : (SMALL_CATEGORY_FILTER[spot.category] ?? 'commercial') === f.category
      if (!ok) return false
    }
    if (f.municipalityCode && spot.municipalityCode && spot.municipalityCode !== f.municipalityCode) return false
    if (q && !normalize(spot.name).includes(q)) return false
    return true
  })
}

