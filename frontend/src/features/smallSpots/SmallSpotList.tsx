import type { SmallSpot } from '../../api'
import { DirectionsLink } from '../../components/DirectionsLink'
import { PixelArt } from '../../components/PixelArt'
import { Card, CardTitle } from '../../components/ui'
import { SMALL_SPOT_DAILY_LIMIT, SPOT_TIERS, TIER_STYLES } from '../../domain/spotTiers'
import { SHOP_OBJECT, SPOT_OBJECT_SIZE } from '../map/spotObjects'
import type { SmallSpotsState } from './useSmallSpots'

const formatM = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`)
/** 一覧に出す数（小スポットは地図で分かれば十分なので、近い数件だけ） */
const LIST_SIZE = 5

/** 近くのお店（小スポット）の一覧 */
export function SmallSpotList({
  state,
  usingDemoCenter,
  locationReady,
  claimedToday,
  todayCount,
  onShowOnMap,
  onDemoArrive,
  maxItems = LIST_SIZE,
  emptyMessage = '近くに登録されているお店が見つかりませんでした。',
}: {
  /** 一覧に出すお店の数（近い順） */
  maxItems?: number
  /** お店が 1 つもないときの文（検索で 0 件のときなど） */
  emptyMessage?: string
  state: SmallSpotsState
  /** 現在地の代わりに、デモ用の場所（松山市の中心部）のまわりを表示している */
  usingDemoCenter: boolean
  locationReady: boolean
  /** いまは受け取れないお店（前に受け取ってから 10 時間たっていない） */
  claimedToday: readonly string[]
  /** 今日、小スポットで報酬を受け取った回数 */
  todayCount: number
  onShowOnMap: (spot: SmallSpot) => void
  /** テスト用の操作がオンのときだけ（管理者） */
  onDemoArrive?: (spot: SmallSpot) => void
}) {
  const claimed = new Set(claimedToday)
  return (
    <Card className="border-leaf-600 bg-leaf-50" tour="small-spots">
      <CardTitle
        aside={
          <span className={`rounded-full border-2 px-2 py-0.5 text-xs font-bold ${TIER_STYLES.small.badge}`}>
            今日 {todayCount} / {SMALL_SPOT_DAILY_LIMIT}
          </span>
        }
      >
        近くの小スポット
      </CardTitle>
      <p className="text-sm">
        近くのお店・公園・神社などに着くと、はじめて {SPOT_TIERS.small.firstCoins}コイン。同じお店は{SPOT_TIERS.small.repeatMinHours}時間あけるとまた {SPOT_TIERS.small.repeatCoins}コイン（1日{SMALL_SPOT_DAILY_LIMIT}回まで）。
      </p>
      {usingDemoCenter && (
        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-seto-700">
          テスト：現在地の代わりに、松山市の中心部のまわりのお店を表示しています。
        </p>
      )}

      {state.status === 'idle' && (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-ink-soft">
          {locationReady ? '現在地を確認しています…' : '地図の上の「許可して地図を見る」で現在地を使うと、近くのお店が表示されます。'}
        </p>
      )}
      {state.status === 'loading' && <p className="mt-3 animate-pulse rounded-lg bg-white p-3 text-sm">近くのお店を探しています…</p>}
      {state.status === 'error' && (
        <p role="alert" className="mt-3 rounded-lg bg-white p-3 text-sm font-bold text-red-700">
          近くのお店を読み込めませんでした。時間をおいて、冒険の画面を開き直してください。
        </p>
      )}
      {state.status === 'ready' && state.spots.length === 0 && (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-ink-soft">{emptyMessage}</p>
      )}
      {state.status === 'ready' && state.spots.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="近くの小スポット一覧">
          {state.spots.slice(0, maxItems).map((spot, index) => {
            const done = claimed.has(spot.osmId)
            return (
              <li key={spot.osmId} className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-ink/15 bg-white p-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-leaf-50">
                  <PixelArt width={SPOT_OBJECT_SIZE} height={SPOT_OBJECT_SIZE} layers={[SHOP_OBJECT]} style={{ width: 30, height: 30 }} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug break-words">{spot.name}</span>
                  <span className="block text-xs text-ink-soft">
                    {spot.category}・約{formatM(spot.distanceM)}
                    {done && <span className="ml-1 font-bold text-leaf-700">受け取り済み（{SPOT_TIERS.small.repeatMinHours}時間後にまた）</span>}
                  </span>
                </span>
                <span className="flex w-full justify-end gap-1.5 min-[480px]:w-auto">
                  <button type="button" onClick={() => onShowOnMap(spot)} className="rpg-button min-h-10 bg-white px-2 text-sm">
                    地図
                  </button>
                  <DirectionsLink destination={spot} name={spot.name} short className="min-h-10 bg-seto-50 px-2 text-sm" />
                  {onDemoArrive && !done && (
                    <button
                      type="button"
                      onClick={() => onDemoArrive(spot)}
                      data-tour={index === 0 ? 'small-demo-arrive' : undefined}
                      className="rpg-button min-h-10 bg-leaf-100 px-2 text-sm"
                    >
                      テスト：着いた
                    </button>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-2 text-xs text-ink-soft">小スポットの情報：© OpenStreetMap contributors（2026年12月時点）。現在地は外に送りません。</p>
    </Card>
  )
}
