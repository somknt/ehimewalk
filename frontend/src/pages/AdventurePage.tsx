import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { testTools } from '../features/admin/testMode'
import { TierBadge } from '../components/TierMikans'
import { Link, Navigate, useSearchParams } from 'react-router'
import { api, type SmallSpot, type SpotStatus } from '../api'
import { DirectionsLink } from '../components/DirectionsLink'
import { NAV_ICONS } from '../components/icons'
import { PixelArt } from '../components/PixelArt'
import { Badge, Card, ErrorMessage } from '../components/ui'
import { getItem } from '../data/items'
import { SPOTS } from '../data/spots'
import { distanceMeters } from '../domain/geo'
import { shortDescription, spotRewardLabel, TIER_STYLES } from '../domain/spotTiers'
import type { TouristSpot, Visit } from '../domain/types'
import { activeFilterCount, EMPTY_FILTER, filterSmallSpots, filterSpots, type SpotFilterState } from '../features/map/spotFilter'
import { SpotFilterPanel } from '../features/map/SpotFilters'
import { useLocationPermission, type LocationPermission } from '../features/geo/useLocationPermission'
import type { MapPosition } from '../features/map/SpotMap'
import { SMALL_SPOT_MIN_ZOOM, SPOT_OBJECT_SIZE, spotObject } from '../features/map/spotObjects'
import { arrivalKey, type ArrivalTarget } from '../features/smallSpots/arrival'
import { ArrivalBanner } from '../features/smallSpots/ArrivalBanner'
import { SmallSpotList } from '../features/smallSpots/SmallSpotList'
import { useSmallSpots } from '../features/smallSpots/useSmallSpots'
import { useAsyncData } from '../hooks/useAsyncData'
import { useSession } from '../session/sessionContext'

// 地図のライブラリは大きいため、冒険画面を開いたときにだけ読み込む
const SpotMap = lazy(() => import('../features/map/SpotMap').then((m) => ({ default: m.SpotMap })))

/** 以前の冒険画面のタブ（?tab=…）は、移った先の画面を開く */
const LEGACY_TABS: Record<string, string> = {
  quests: '/adventure/quests?tab=common',
  ai: '/adventure/quests?tab=ai',
  quest: '/adventure/quests?tab=ai',
  zukan: '/mypage/zukan',
  spots: '/adventure?sheet=spots',
  map: '/adventure',
}
const loadVisits = () => api.getVisits()
const LARGE_COUNT = SPOTS.filter((s) => s.tier === 'large').length
const MEDIUM_COUNT = SPOTS.filter((s) => s.tier === 'medium').length

const formatDistance = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`)
/** テスト用の操作がオンで現在地が無いときに、近くのお店を探す場所（松山市の中心部・大街道のあたり） */
const DEMO_SMALL_SPOT_CENTER = { latitude: 33.8435, longitude: 132.7705 }
const NO_SMALL_SPOTS: never[] = []
/** 地図で見ている場所のまわりの小スポット（現在地のまわりより多めに出す） */
const VIEW_SMALL_OPTIONS = { maxShown: 200, maxDistanceM: 2500 }
const NO_VISITS: never[] = []

/** 一覧に一度に出す数（スマホで重くならないように。もっと見るで増やす） */
const LIST_PAGE = 20

function SpotList({
  spots: source,
  visits,
  position,
  onShowOnMap,
}: {
  spots: readonly TouristSpot[]
  visits: readonly Visit[]
  position: MapPosition | null
  onShowOnMap: (spotId: string) => void
}) {
  const [shown, setShown] = useState(LIST_PAGE)
  const visited = new Set(visits.map((v) => v.spotId))
  // 現在地が分かれば近い順。分からなければ大スポット → 中スポットの順（登録順）
  const spots = source
    .map((spot) => ({ spot, distance: position ? distanceMeters(position, spot) : null }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0) || Number(b.spot.tier === 'large') - Number(a.spot.tier === 'large'))
  if (spots.length === 0) return <p className="rounded-xl bg-white p-3 text-sm">条件に合う中・大スポットはありません。</p>
  return (
    <>
    <ul className="grid gap-3 md:grid-cols-2" aria-label="観光スポット一覧">
      {spots.slice(0, shown).map(({ spot, distance }, index) => (
        <li key={spot.spotId}>
          <Card className="flex h-full flex-col p-3">
            <div className="flex gap-3">
              <div
                className={`flex shrink-0 items-center justify-center rounded-xl border-2 bg-seto-50 ${TIER_STYLES[spot.tier].ring} ${
                  spot.tier === 'large' ? 'size-16' : 'size-12'
                }`}
              >
                <PixelArt
                  width={SPOT_OBJECT_SIZE}
                  height={SPOT_OBJECT_SIZE}
                  layers={[spotObject(spot).layer]}
                  style={spot.tier === 'large' ? { width: 48, height: 48 } : { width: 34, height: 34 }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <TierBadge tier={spot.tier} />
                    <h2 className={`font-pixel ${spot.tier === 'large' ? 'text-xl' : 'text-lg'}`}>{spot.name}</h2>
                  </div>
                  {visited.has(spot.spotId) ? <Badge tone="leaf">訪問済み</Badge> : <Badge tone="gray">未訪問</Badge>}
                </div>
                <p className="text-sm text-ink-soft">
                  {spot.municipality}
                  {distance !== null && `・現在地から約${formatDistance(distance)}（直線）`}
                </p>
                <p className="mt-1 text-sm font-bold text-mikan-800">{spotRewardLabel(spot.tier, getItem(spot.rewardItemId))}</p>
              </div>
            </div>
            {/* 大スポットはくわしい説明、中スポットは軽い説明（最初の 1 文） */}
            <p className="mt-2 flex-1 text-sm">{spot.tier === 'large' ? spot.description : shortDescription(spot)}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onShowOnMap(spot.spotId)} className="rpg-button bg-white px-2 text-base">
                地図で見る
              </button>
              <Link
                to={`/adventure/spots/${spot.spotId}`}
                className="rpg-button bg-mikan-100 px-2 text-base"
                data-tour={index === 0 ? 'spot-detail' : undefined}
              >
                くわしく・チェックイン
              </Link>
              <DirectionsLink destination={spot} name={spot.name} className="col-span-2 bg-seto-50 px-2 text-base" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
    {spots.length > shown && (
      <button type="button" onClick={() => setShown((n) => n + LIST_PAGE)} className="rpg-button mt-3 w-full bg-white text-base">
        もっと見る（あと {spots.length - shown} か所）
      </button>
    )}
    </>
  )
}

/** 地図を表示する前に、現在地を使ってよいかを聞く */
function LocationPrompt({ permission, onAllow, onDecline }: { permission: LocationPermission; onAllow: () => void; onDecline: () => void }) {
  if (permission !== 'ask') return null
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-prompt-title"
      className="absolute inset-0 z-[800] flex items-center justify-center bg-ink/55 p-4 lg:rounded-2xl"
    >
      <div className="w-full max-w-sm rounded-2xl border-[4px] border-ink bg-white p-5 shadow-[0_6px_0_0_var(--color-ink)]">
        <h2 id="location-prompt-title" className="font-pixel text-xl">
          現在地を地図に表示しますか？
        </h2>
        <p className="mt-2">あなたのキャラクターが、地図の上を現在地に合わせて歩きます。近いスポットも分かるようになります。</p>
        <p className="mt-2 text-sm text-ink-soft">
          位置情報は、冒険画面を開いている間だけ使います。外部に送ったり保存したりしません（チェックインのときだけ、判定に使います）。近くのお店（小スポット）も、アプリの中のデータから探します。
        </p>
        <button
          type="button"
          onClick={onAllow}
          className="rpg-button mt-4 w-full bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]"
        >
          許可して地図を見る
        </button>
        <button type="button" onClick={onDecline} className="rpg-button mt-2 w-full bg-white">
          今は使わない
        </button>
      </div>
    </div>
  )
}

const LOCATION_NOTES: Partial<Record<LocationPermission, string>> = {
  declined: '現在地は表示していません。',
  denied: '位置情報が許可されていないため、現在地を表示できません。ブラウザの設定で、このサイトの位置情報を許可してください。',
  unavailable: 'この端末・ブラウザでは位置情報を使えません。',
}

/** 冒険：画面いっぱいの地図。スポットの一覧は、下から引き出して見る */
export function AdventurePage() {
  const [params, setParams] = useSearchParams()
  const legacy = params.get('tab')
  const sheetOpen = params.get('sheet') === 'spots'
  const setSheetOpen = (open: boolean) => setParams(open ? { sheet: 'spots' } : {}, { replace: true })
  const { session } = useSession()
  const { state, reload, refresh } = useAsyncData(loadVisits)
  const location = useLocationPermission()
  const [position, setPosition] = useState<MapPosition | null>(null)
  const [focus, setFocus] = useState<{ spotId: string; at: number } | undefined>()
  const [focusPoint, setFocusPoint] = useState<{ latitude: number; longitude: number; at: number } | undefined>()
  const note = LOCATION_NOTES[location.permission]

  // ---- 小スポット（近くのお店）と到着の知らせ ----
  const demoMode = testTools() !== null
  // 現在地があればそのまわり、なければテスト用の操作がオンのときだけ松山市の中心部のまわりを探す
  const smallCenter = position ?? (demoMode ? DEMO_SMALL_SPOT_CENTER : null)
  const smallSpots = useSmallSpots(smallCenter)
  const [claimedToday, setClaimedToday] = useState<string[]>([])
  const [smallTodayCount, setSmallTodayCount] = useState(0)
  const reloadSmallStatus = useCallback(() => {
    api.getSmallSpotStatus().then(
      (s) => {
        setClaimedToday(s.claimedToday)
        setSmallTodayCount(s.todayCount)
      },
      () => undefined,
    )
  }, [])
  useEffect(() => reloadSmallStatus(), [reloadSmallStatus])
  // デモ：一覧の「デモ：着いた」で開く知らせ（現地にいるものとしてチェックインする）
  const [demoArrival, setDemoArrival] = useState<ArrivalTarget | null>(null)
  const readySmallSpots = smallSpots.status === 'ready' ? smallSpots.spots : NO_SMALL_SPOTS
  // 地図を拡大して見ている場所のまわりの小スポットも、地図に出す（現在地から離れた場所を見ているとき）
  const [mapView, setMapView] = useState<{ latitude: number; longitude: number; zoom: number } | null>(null)
  const viewSmall = useSmallSpots(mapView && mapView.zoom >= SMALL_SPOT_MIN_ZOOM ? mapView : null, VIEW_SMALL_OPTIONS)
  const mapSmallSpots = useMemo(() => {
    if (viewSmall.status !== 'ready') return readySmallSpots
    const seen = new Set(readySmallSpots.map((s) => s.osmId))
    return [...readySmallSpots, ...viewSmall.spots.filter((s) => !seen.has(s.osmId))]
  }, [readySmallSpots, viewSmall])

  // ---- 絞り込み ----
  const [filter, setFilter] = useState<SpotFilterState>(EMPTY_FILTER)
  const [filterOpen, setFilterOpen] = useState(false)
  const visits = state.status === 'ready' ? state.data : NO_VISITS
  const visitedIds = useMemo(() => new Set(visits.map((v) => v.spotId)), [visits])
  // 「報酬獲得可能」のときだけ、訪問済みのスポットの状況をサーバーに問い合わせる
  const [statuses, setStatuses] = useState<ReadonlyMap<string, SpotStatus> | null>(null)
  const wantStatuses = filter.visit === 'claimable'
  const visitedKey = [...visitedIds].sort().join(',')
  useEffect(() => {
    if (!wantStatuses || !visitedKey) return
    let cancelled = false
    api.getSpotStatuses(visitedKey.split(',')).then(
      (rows) => {
        if (!cancelled) setStatuses(new Map(rows.map((row) => [row.spotId, row])))
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [wantStatuses, visitedKey])
  const filteredSpots = useMemo(() => filterSpots(SPOTS, filter, visitedIds, statuses), [filter, visitedIds, statuses])
  const claimedSet = useMemo(() => new Set(claimedToday), [claimedToday])
  const filteredSmall = useMemo(() => filterSmallSpots(mapSmallSpots, filter, claimedSet), [mapSmallSpots, filter, claimedSet])
  const filterCount = activeFilterCount(filter)
  // 地図の円（半径 80m）の中のスポットをタップしたとき：クルンと回ったあと、すぐチェックインして結果を出す
  const [tapped, setTapped] = useState<{ target: ArrivalTarget; at: number } | null>(null)
  const onReach = useCallback((target: ArrivalTarget) => {
    setDemoArrival(null)
    setTapped({ target, at: Date.now() })
  }, [])
  const arrival = demoArrival ?? tapped?.target ?? null
  const closeArrival = () => {
    setDemoArrival(null)
    setTapped(null)
  }
  // 一覧から地図に移るときは、一覧を閉じて地図を見せる
  const showSpotOnMap = (spotId: string) => {
    setSheetOpen(false)
    setFocus({ spotId, at: Date.now() })
  }
  const demoArrive = (spot: SmallSpot) => {
    setSheetOpen(false)
    setDemoArrival({ tier: 'small', spot })
  }

  if (legacy && LEGACY_TABS[legacy]) return <Navigate to={LEGACY_TABS[legacy]} replace />

  return (
    <div className="relative h-full" data-tour="adventure-map">
      <h1 className="sr-only">冒険</h1>

      {state.status === 'error' ? (
        <div className="p-4">
          <ErrorMessage message={state.message} onRetry={reload} />
        </div>
      ) : state.status === 'ready' && location.permission !== 'unknown' ? (
        <Suspense fallback={<div className="h-full animate-pulse bg-seto-50" />}>
          <SpotMap
            fullScreen
            hideLegend={arrival !== null}
            visits={state.data}
            spots={filteredSpots}
            character={session.character}
            trackLocation={location.permission === 'granted'}
            focusSpotId={focus}
            onPosition={setPosition}
            onLocationError={location.onError}
            smallSpots={filteredSmall}
            claimedSmallSpotIds={claimedToday}
            onSmallSpotDemo={demoMode ? demoArrive : undefined}
            focusPoint={focusPoint}
            onViewChange={setMapView}
            onReach={onReach}
          />
        </Suspense>
      ) : (
        <div className="h-full animate-pulse bg-seto-50" />
      )}
      <LocationPrompt permission={location.permission} onAllow={location.allow} onDecline={location.decline} />

      {/* 絞り込み（地図の左上、拡大・縮小のボタンの下） */}
      {!sheetOpen && !arrival && (
        <button
          type="button"
          onClick={() => setFilterOpen((open) => !open)}
          aria-expanded={filterOpen}
          data-tour="adventure-filter"
          className="absolute top-[5.6rem] left-[10px] z-[550] min-h-10 rounded-full border-[3px] border-ink bg-white px-3 text-sm font-bold shadow-[0_3px_0_0_var(--color-ink)]"
        >
          絞り込み{filterCount > 0 && <span className="ml-1 rounded-full bg-mikan-500 px-1.5 text-white">{filterCount}</span>}
        </button>
      )}
      {filterOpen && !sheetOpen && (
        <SpotFilterPanel value={filter} onChange={setFilter} onClose={() => setFilterOpen(false)} resultCount={filteredSpots.length} />
      )}

      {/* スポットに着いたときの知らせ（地図の上に重ねる） */}
      {arrival && (
        <div className="absolute inset-x-2 top-2 z-[700] mx-auto max-h-[70%] max-w-md overflow-y-auto rounded-2xl">
          <ArrivalBanner
            key={arrivalKey(arrival) + (demoArrival ? ':demo' : `:${tapped?.at ?? 0}`)}
            target={arrival}
            position={demoArrival ? null : position}
            onClose={closeArrival}
            autoCheckIn={!demoArrival}
            onCheckedIn={() => {
              reloadSmallStatus()
              // 大・中スポットの訪問を地図と図鑑に反映する（読み込み中の表示には戻さない）
              if (arrival.tier !== 'small') void refresh()
            }}
          />
        </div>
      )}

      {/* 現在地を使っていないときの案内 */}
      {note && !sheetOpen && (
        <p className="absolute bottom-[calc(var(--sheet-bar,3.5rem)+1.75rem)] left-2 z-[550] flex max-w-[60%] flex-wrap items-center gap-x-2 rounded-xl border-2 border-ink/30 bg-white/95 px-2 py-1 text-xs text-ink-soft">
          {note}
          {location.permission === 'declined' && (
            <button type="button" onClick={location.allow} className="font-bold text-seto-700 underline">
              現在地を表示する
            </button>
          )}
        </p>
      )}

      {/* スポット一覧（下から引き出す） */}
      <section
        aria-label="スポット一覧"
        className={`absolute inset-x-0 bottom-0 z-[600] flex flex-col rounded-t-2xl border-t-[3px] border-ink bg-cream shadow-[0_-4px_12px_rgba(61,43,31,0.25)] transition-[height] duration-300 motion-reduce:transition-none lg:rounded-b-2xl lg:border-x-[3px] lg:border-b-[3px] ${
          // 開いたら画面いっぱい（地図にもどるときは下のバーの「地図にもどる」）
          sheetOpen ? 'h-full rounded-t-none border-t-0' : 'h-[var(--sheet-bar,3.5rem)]'
        }`}
      >
        {/* 下のバー：スポット一覧（引き出す）とクエスト（クエストの画面へ） */}
        <div className="flex h-[var(--sheet-bar,3.5rem)] w-full shrink-0 items-center gap-2 px-2">
          <button
            type="button"
            onClick={() => setSheetOpen(!sheetOpen)}
            aria-expanded={sheetOpen}
            data-tour="adventure-sheet-toggle"
            className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-[3px] border-ink bg-white px-2 shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
          >
            <PixelArt width={8} height={8} layers={[NAV_ICONS.zukan]} className="shrink-0 text-seto-600" style={{ width: 20, height: 20 }} />
            <span className="flex min-w-0 flex-col items-start leading-tight">
              <span className="font-pixel text-base whitespace-nowrap">{sheetOpen ? '▼ 地図にもどる' : 'スポット一覧'}</span>
              {!sheetOpen && (
                <span className="text-[0.65rem] whitespace-nowrap text-ink-soft">
                  大{LARGE_COUNT}・中{MEDIUM_COUNT}・近くのお店
                </span>
              )}
            </span>
          </button>
          {!sheetOpen && (
            <Link
              to="/adventure/quests"
              data-tour="adventure-quests"
              className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border-[3px] border-ink bg-mikan-400 px-3 text-white shadow-[0_3px_0_0_var(--color-ink)] [text-shadow:1px_1px_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
            >
              <PixelArt width={8} height={8} layers={[NAV_ICONS.quest]} className="shrink-0 text-white" style={{ width: 20, height: 20 }} />
              <span className="font-pixel text-base">クエスト</span>
            </Link>
          )}
        </div>
        {sheetOpen && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-4">
            <SmallSpotList
              state={smallSpots}
              usingDemoCenter={!position && demoMode}
              locationReady={location.permission === 'granted'}
              claimedToday={claimedToday}
              todayCount={smallTodayCount}
              onShowOnMap={(spot) => {
                setSheetOpen(false)
                setFocusPoint({ latitude: spot.latitude, longitude: spot.longitude, at: Date.now() })
              }}
              onDemoArrive={demoMode ? demoArrive : undefined}
            />
            {filterCount > 0 && (
              <p className="rounded-xl bg-mikan-50 px-3 py-2 text-sm">
                絞り込み中（中・大スポット {filteredSpots.length} か所）。
                <button type="button" onClick={() => setFilter(EMPTY_FILTER)} className="ml-1 font-bold text-seto-700 underline">
                  解除する
                </button>
              </p>
            )}
            {state.status === 'ready' && <SpotList spots={filteredSpots} visits={state.data} position={position} onShowOnMap={showSpotOnMap} />}
            <p className="text-xs text-ink-soft">
              地図：© OpenStreetMap contributors。歩きスマホはやめましょう。立入禁止の場所には入らないでください。
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
