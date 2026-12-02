// スポットの分類（category）と、地図のフィルターのまとまり（.kiro/specs/ehime-spot-expansion/design.md 3.4）
import type { TouristSpot } from './types'

export const CATEGORY_LABELS: Record<string, string> = {
  convenience: 'コンビニ',
  supermarket: 'スーパー',
  drugstore: 'ドラッグストア',
  pharmacy: '薬局',
  bookstore: '本屋',
  bakery: 'パン屋',
  clothes: '服屋',
  general_store: '雑貨・商店',
  restaurant: '飲食店',
  cafe: 'カフェ',
  fast_food: 'ファストフード',
  park: '公園',
  shrine: '神社',
  temple: '寺院',
  castle: '城',
  museum: '博物館・美術館',
  historic_site: '史跡・町並み',
  culture: '文化施設',
  monument: '石碑・記念碑',
  artwork: '銅像・アート',
  library: '図書館',
  nature: '自然',
  viewpoint: '展望・高原',
  onsen: '温泉',
  michi_no_eki: '道の駅',
  shopping_street: '商店街',
  commercial: '商業施設',
  station: '駅',
  bus_stop: 'バス停',
  post_office: '郵便局',
  community_centre: '公民館',
  sports_centre: '体育館',
  landmark: '名所',
}

/** 地図のフィルター（分類のまとまり） */
export const CATEGORY_FILTERS = [
  { id: 'convenience', label: 'コンビニ', categories: ['convenience'] },
  { id: 'food', label: '飲食店', categories: ['restaurant', 'cafe', 'fast_food', 'bakery'] },
  { id: 'park', label: '公園', categories: ['park'] },
  { id: 'worship', label: '神社・寺院', categories: ['shrine', 'temple'] },
  { id: 'culture', label: '歴史・文化', categories: ['castle', 'museum', 'historic_site', 'culture', 'monument', 'artwork', 'library'] },
  { id: 'nature', label: '自然', categories: ['nature', 'viewpoint'] },
  { id: 'onsen', label: '温泉', categories: ['onsen'] },
  {
    id: 'commercial',
    label: '商業施設',
    categories: ['supermarket', 'drugstore', 'pharmacy', 'bookstore', 'clothes', 'general_store', 'commercial', 'shopping_street', 'michi_no_eki'],
  },
] as const

export type CategoryFilterId = (typeof CATEGORY_FILTERS)[number]['id']

export function categoryLabel(category: string | undefined): string {
  return (category && CATEGORY_LABELS[category]) || '名所'
}

/** 分類が決まっていない既存のスポットは、タグから推し量る */
export function spotCategory(spot: Pick<TouristSpot, 'category' | 'tags' | 'kind'>): string {
  if (spot.category) return spot.category
  if (spot.tags.includes('城')) return 'castle'
  if (spot.tags.includes('温泉')) return 'onsen'
  if (spot.tags.includes('寺')) return 'temple'
  if (spot.kind === 'culture') return 'museum'
  return 'landmark'
}

export function matchesCategoryFilter(category: string, filter: CategoryFilterId): boolean {
  const group = CATEGORY_FILTERS.find((f) => f.id === filter)
  return group ? (group.categories as readonly string[]).includes(category) : true
}

/** 地方（東予・中予・南予）の順 */
export const REGIONS = ['東予', '中予', '南予'] as const
