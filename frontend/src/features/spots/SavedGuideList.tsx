// 保存した AI 観光ガイド（お気に入り・最近）。地図の「AI観光ガイド」の一覧の「保存したガイド」で出す。
// 押すと、そのスポットの画面の AI ガイドを開く（保存した答えを出すので、回数は使わない）
import { useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import type { AiGuide } from '../../api/aiQuestClient'
import { Card, CardTitle } from '../../components/ui'
import { getSpot } from '../../data/spots'
import { StarButton } from '../ai/StarButton'
import { aiGuideHistory, MAX_FAVORITE_GUIDES, MAX_RECENT_GUIDES } from './aiGuideHistory'

const formatSavedAt = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )

const BACK = { to: '/adventure?sheet=spots&for=guide&view=saved', label: '保存したガイドへもどる' }

function GuideList({ title, counter, empty, guides, favoriteIds }: { title: string; counter: string; empty: string; guides: AiGuide[]; favoriteIds: ReadonlySet<string> }) {
  return (
    <Card>
      <CardTitle aside={<span className="text-sm text-ink-soft">{counter}</span>}>{title}</CardTitle>
      {guides.length === 0 ? (
        <p className="text-sm text-ink-soft">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {guides.map((guide) => {
            const spot = getSpot(guide.spotId)
            return (
              <li key={guide.spotId} className="flex items-stretch gap-2">
                <Link
                  to={`/adventure/spots/${guide.spotId}`}
                  state={{ back: BACK }}
                  className="min-w-0 flex-1 rounded-xl border-[3px] border-ink/20 bg-white px-3 py-2 hover:border-ink"
                >
                  <span className="block truncate font-bold">{spot?.name ?? guide.spotId}</span>
                  <span className="block truncate text-xs text-ink-soft">
                    {spot?.municipality ? `${spot.municipality}・` : ''}
                    {guide.intro}
                  </span>
                  <span className="block text-[0.65rem] text-ink-soft">{formatSavedAt(guide.createdAt)}</span>
                </Link>
                <StarButton compact favorite={favoriteIds.has(guide.spotId)} onClick={() => aiGuideHistory.toggleFavorite(guide)} />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

export function SavedGuideList() {
  const history = useSyncExternalStore(aiGuideHistory.subscribe, aiGuideHistory.getSnapshot)
  const favoriteIds = new Set(history.favorites.map((g) => g.spotId))
  return (
    <div className="space-y-3">
      <GuideList
        title="お気に入り"
        counter={`${history.favorites.length} / ${MAX_FAVORITE_GUIDES}`}
        empty="ガイドの ☆ を押すと、ここに保存されます。"
        guides={history.favorites}
        favoriteIds={favoriteIds}
      />
      <GuideList
        title="最近のガイド"
        counter={`直近${MAX_RECENT_GUIDES}件`}
        empty="まだガイドはありません。「スポットを選ぶ」から聞いてみましょう。"
        guides={history.recent}
        favoriteIds={favoriteIds}
      />
      <p className="text-xs text-ink-soft">ガイドはこの端末のブラウザにだけ保存します。保存したガイドは、AIの回数を使わずに見られます。</p>
    </div>
  )
}
