import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { testTools } from '../features/admin/testMode'
import { TierBadge, TierMikans } from '../components/TierMikans'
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
import type { SpotTier, TouristSpot, Visit } from '../domain/types'
import { activeFilterCount, EMPTY_FILTER, filterSmallSpots, filterSpots, type SpotFilterState } from '../features/map/spotFilter'
import { SpotFilterPanel } from '../features/map/SpotFilters'
import { useLocationPermission, type LocationPermission } from '../features/geo/useLocationPermission'
import type { MapPosition } from '../features/map/SpotMap'
import { SMALL_SPOT_MIN_ZOOM, SPOT_OBJECT_SIZE, spotObject } from '../features/map/spotObjects'
import { arrivalKey, type ArrivalTarget } from '../features/smallSpots/arrival'
import { ArrivalBanner } from '../features/smallSpots/ArrivalBanner'
import { SmallSpotList } from '../features/smallSpots/SmallSpotList'
import { aiGuideHistory } from '../features/spots/aiGuideHistory'
import { SavedGuideList } from '../features/spots/SavedGuideList'
import { useSmallSpots, type SmallSpotsState } from '../features/smallSpots/useSmallSpots'
import { useAsyncData } from '../hooks/useAsyncData'
import { useSession } from '../session/sessionContext'

// 地図のライブラリは大きいため、冒険画面を開いたときにだけ読み込む
const SpotMap = lazy(() => import('../features/map/SpotMap').then((m) => ({ default: m.SpotMap })))

/** 以前の冒険画面のタブ（?tab=…）は、移った先の画面を開く */
const LEGACY_TABS: Record<string, string> = {
  quests: '/adventure/quests?tab=global',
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

/** 下のバー（スポット一覧・クエスト）より上に出すもの（右下のボタン・現在地の案内）の位置 */
const BOTTOM_BAR_CLEARANCE = '5.5rem'

/** 地図の上の、AI の入り口のボタン（「AI」の印つき） */
function AiShortcut({
  to,
  onClick,
  title,
  detail,
  tone,
  icon,
  tour,
}: {
  to?: string
  onClick?: () => void
  title: string
  detail: string
  tone: string
  icon: 'quest' | 'zukan'
  tour: string
}) {
  const className = `relative flex min-h-12 min-w-0 flex-1 items-center gap-1.5 rounded-xl border-[3px] border-ink px-2 py-1 text-left text-white shadow-[0_3px_0_0_var(--color-ink)] [text-shadow:1px_1px_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none ${tone}`
  const content = (
    <>
      <span
        aria-hidden="true"
        className="shrink-0 rounded-md border-2 border-ink bg-white px-1 font-pixel text-xs leading-tight text-ink [text-shadow:none]"
      >
        AI
      </span>
      <PixelArt width={8} height={8} layers={[NAV_ICONS[icon]]} className="hidden shrink-0 text-white min-[400px]:block" style={{ width: 20, height: 20 }} />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="font-pixel text-sm whitespace-nowrap min-[400px]:text-base">{title}</span>
        <span className="truncate text-[0.65rem] font-bold">{detail}</span>
      </span>
    </>
  )
  return to ? (
    <Link to={to} data-tour={tour} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} data-tour={tour} className={className}>
      {content}
    </button>
  )
}

/** 一覧に一度に出す数（スマホで重くならないように。もっと見るで増やす） */
const LIST_PAGE = 20
/** みかん 1 個（近くのお店）だけを見るときに出す、近くのお店の数 */
const SMALL_ONLY_LIST_SIZE = 20

function SpotList({
  spots: source,
  visits,
  position,
  onShowOnMap,
  guideMode = false,
}: {
  spots: readonly TouristSpot[]
  visits: readonly Visit[]
  position: MapPosition | null
  onShowOnMap: (spotId: string) => void
  /** 上の「AI観光ガイド」から開いたとき：「AIガイドに聞く」を大きく出す */
  guideMode?: boolean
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
            {guideMode ? (
              <Link
                to={`/adventure/spots/${spot.spotId}?guide=1`}
                state={{ back: { to: '/adventure?sheet=spots&for=guide', label: 'AI観光ガイドの一覧へもどる' } }}
                className="rpg-button mt-3 w-full bg-leaf-500 text-base text-white [text-shadow:1px_1px_0_var(--color-ink)]"
                data-tour={index === 0 ? 'spot-ai-guide' : undefined}
              >
                AIガイドに聞く
              </Link>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onShowOnMap(spot.spotId)} className="rpg-button bg-white px-2 text-base">
                  地図で見る
                </button>
                <Link
                  to={`/adventure/spots/${spot.spotId}`}
                  state={{ back: { to: '/adventure?sheet=spots', label: 'スポット一覧へもどる' } }}
                  className="rpg-button bg-mikan-100 px-2 text-base"
                  data-tour={index === 0 ? 'spot-detail' : undefined}
                >
                  くわしく・チェックイン
                </Link>
                <DirectionsLink destination={spot} name={spot.name} className="col-span-2 bg-seto-50 px-2 text-base" />
              </div>
            )}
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

/** スポット一覧の検索（名前・市町。ひらがな・カタカナの違いは気にしない） */
function SpotSearchField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">スポットを名前で探す</span>
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg">
        🔍
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="スポット名・市町で探す"
        enterKeyHint="search"
        autoComplete="off"
        className="block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white pr-3 pl-10 text-base"
      />
    </label>
  )
}

/** 一覧のボタン：みかん 1 個（近くのお店）・2 個（中）・3 個（大）。もう一度押すと、すべてに戻る */
const TIER_BUTTONS: { tier: SpotTier; caption: string }[] = [
  { tier: 'small', caption: '近くのお店' },
  { tier: 'medium', caption: `中スポット ${MEDIUM_COUNT}` },
  { tier: 'large', caption: `大スポット ${LARGE_COUNT}` },
]

function TierButtons({ value, onChange }: { value: SpotTier | null; onChange: (next: SpotTier | null) => void }) {
  return (
    <div role="group" aria-label="みかんの数（位）でしぼりこむ" className="grid grid-cols-3 gap-2">
      {TIER_BUTTONS.map(({ tier, caption }) => {
        const selected = value === tier
        return (
          <button
            key={tier}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : tier)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-[3px] px-1 shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none ${
              selected ? `border-ink ${TIER_STYLES[tier].badge}` : 'border-ink bg-white'
            }`}
          >
            <TierMikans tier={tier} size={20} />
            <span className="text-[0.7rem] leading-tight font-bold whitespace-nowrap">{caption}</span>
          </button>
        )
      })}
    </div>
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

/** 冒険：画面いっぱいの地図。上の「スポット一覧」で、画面いっぱいの一覧を開く */
export function AdventurePage() {
  const [params, setParams] = useSearchParams()
  const legacy = params.get('tab')
  const sheetOpen = params.get('sheet') === 'spots'
  // 上の「AI観光ガイド」から開いた一覧（聞きたいスポットを選ぶ。お店＝小スポットにはガイドがないので出さない）
  const guideMode = sheetOpen && params.get('for') === 'guide'
  // AI 観光ガイドの「保存したガイド」（最近・お気に入り）
  const guideSaved = guideMode && params.get('view') === 'saved'
  const guideHistory = useSyncExternalStore(aiGuideHistory.subscribe, aiGuideHistory.getSnapshot)
  const savedGuideCount = new Set([...guideHistory.recent, ...guideHistory.favorites].map((g) => g.spotId)).size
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

  // ---- スポット一覧の検索と、みかんの数（位）のボタン（一覧だけに効く。地図のピンは「絞り込み」で） ----
  const [listQuery, setListQuery] = useState('')
  const [listTier, setListTier] = useState<SpotTier | null>(null)
  const listSpots = useMemo(
    () => filterSpots(filteredSpots, { ...EMPTY_FILTER, tier: listTier ?? 'all', query: listQuery }, visitedIds, statuses),
    [filteredSpots, listTier, listQuery, visitedIds, statuses],
  )
  // 小スポットは、現在地のまわりのお店だけ（数が多いため）
  const listSmallSpots = useMemo<SmallSpotsState>(
    () =>
      smallSpots.status === 'ready'
        ? { ...smallSpots, spots: filterSmallSpots(smallSpots.spots, { ...EMPTY_FILTER, query: listQuery }, claimedSet) }
        : smallSpots,
    [smallSpots, listQuery, claimedSet],
  )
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
  // テスト：着いた。地図のピンがクルンと回ってから（SpotMap が onDemoArrive を呼ぶ）、現地にいるものとしてチェックインする
  const [demoSpin, setDemoSpin] = useState<{ target: ArrivalTarget; at: number } | null>(null)
  const demoArrive = (spot: SmallSpot) => {
    setSheetOpen(false)
    setTapped(null)
    setDemoSpin({ target: { tier: 'small', spot }, at: Date.now() })
  }
  const onDemoArrive = useCallback((target: ArrivalTarget) => {
    // 回し終わった頼みは消す（一覧を開け閉めしても、もう一度回してチェックインしないように）
    setDemoSpin(null)
    setTapped(null)
    setDemoArrival(target)
  }, [])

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
            visits={state.data}
            spots={filteredSpots}
            character={session.character}
            trackLocation={location.permission === 'granted'}
            focusSpotId={focus}
            onPosition={setPosition}
            onLocationError={location.onError}
            smallSpots={filteredSmall}
            claimedSmallSpotIds={claimedToday}
            onDemoArrive={demoMode ? onDemoArrive : undefined}
            // 一覧が閉じて地図が見えてから回す
            demoSpin={sheetOpen ? null : demoSpin}
            focusPoint={focusPoint}
            onViewChange={setMapView}
            onReach={onReach}
            controlsBottom={BOTTOM_BAR_CLEARANCE}
          />
        </Suspense>
      ) : (
        <div className="h-full animate-pulse bg-seto-50" />
      )}
      <LocationPrompt permission={location.permission} onAllow={location.allow} onDecline={location.decline} />

      {/* 上のバー：AI の入り口（AI 散策プラン・AI 観光ガイド）。初めての人にも、どこで AI を使えるかが分かるように */}
      {!sheetOpen && (
        <nav aria-label="AIにおまかせ" className="absolute inset-x-0 top-0 z-[600] flex gap-2 p-2" data-tour="adventure-ai">
          <AiShortcut
            to="/adventure/quests?tab=ai"
            title="AI散策プラン"
            detail="時間と興味から提案"
            tone="bg-seto-500"
            icon="quest"
            tour="adventure-ai-quest"
          />
          <AiShortcut
            onClick={() => setParams({ sheet: 'spots', for: 'guide' }, { replace: true })}
            title="AI観光ガイド"
            detail="スポットを選んで質問"
            tone="bg-leaf-500"
            icon="zukan"
            tour="adventure-ai-guide"
          />
        </nav>
      )}

      {/* 下のバー：スポット一覧（画面いっぱいの一覧を開く）とクエスト（クエストの画面へ）。地図の出典の上に置く */}
      {!sheetOpen && !arrival && (
        <div className="absolute inset-x-2 bottom-6 z-[600] flex gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={false}
            data-tour="adventure-sheet-toggle"
            className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-[3px] border-ink bg-white px-2 shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
          >
            <PixelArt width={8} height={8} layers={[NAV_ICONS.zukan]} className="shrink-0 text-seto-600" style={{ width: 22, height: 22 }} />
            <span className="flex min-w-0 flex-col items-start leading-tight">
              <span className="font-pixel text-base whitespace-nowrap">スポット一覧</span>
              <span className="text-[0.65rem] whitespace-nowrap text-ink-soft">
                大{LARGE_COUNT}・中{MEDIUM_COUNT}・近くのお店
              </span>
            </span>
          </button>
          <Link
            to="/adventure/quests"
            data-tour="adventure-quests"
            className="flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border-[3px] border-ink bg-mikan-400 px-3 text-white shadow-[0_3px_0_0_var(--color-ink)] [text-shadow:1px_1px_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
          >
            <PixelArt width={8} height={8} layers={[NAV_ICONS.quest]} className="shrink-0 text-white" style={{ width: 22, height: 22 }} />
            <span className="font-pixel text-base">クエスト</span>
          </Link>
        </div>
      )}

      {/* 絞り込み（地図の左上、上のバーの下） */}
      {!sheetOpen && !arrival && (
        <button
          type="button"
          onClick={() => setFilterOpen((open) => !open)}
          aria-expanded={filterOpen}
          data-tour="adventure-filter"
          className="absolute top-[4.5rem] left-2 z-[550] min-h-10 rounded-full border-[3px] border-ink bg-white px-3 text-sm font-bold shadow-[0_3px_0_0_var(--color-ink)]"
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
            // 本当に着いたときと同じく、回ったあとすぐチェックインする（テストのときは現地にいるものとして）
            autoCheckIn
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
        <p
          className="absolute left-2 z-[550] flex max-w-[60%] flex-wrap items-center gap-x-2 rounded-xl border-2 border-ink/30 bg-white/95 px-2 py-1 text-xs text-ink-soft"
          style={{ bottom: BOTTOM_BAR_CLEARANCE }}
        >
          {note}
          {location.permission === 'declined' && (
            <button type="button" onClick={location.allow} className="font-bold text-seto-700 underline">
              現在地を表示する
            </button>
          )}
        </p>
      )}

      {/* スポット一覧（画面いっぱい）。上に検索と、みかんの数（位）のボタン */}
      {sheetOpen && (
        <section aria-label="スポット一覧" className="absolute inset-0 z-[600] flex flex-col bg-cream lg:rounded-2xl lg:border-[3px] lg:border-ink">
          <div className="shrink-0 space-y-2 border-b-[3px] border-ink bg-cream p-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-expanded={true}
                aria-label="地図にもどる"
                data-tour="adventure-sheet-toggle"
                className="flex min-h-12 shrink-0 items-center justify-center rounded-xl border-[3px] border-ink bg-white px-3 font-pixel text-base shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
              >
                ◀ 地図
              </button>
              {!guideSaved && <SpotSearchField value={listQuery} onChange={setListQuery} />}
              {guideSaved && (
                <p className="flex min-h-12 min-w-0 flex-1 items-center gap-1.5 font-pixel">
                  <span className="rounded-md border-2 border-ink bg-white px-1 text-xs">AI</span>
                  AI観光ガイド
                </p>
              )}
            </div>
            {/* AI 観光ガイド：スポットを選ぶ ⇄ 保存したガイド（最近・お気に入り） */}
            {guideMode && (
              <div role="group" aria-label="AI観光ガイド" className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['pick', 'スポットを選ぶ'],
                    ['saved', `保存したガイド（${savedGuideCount}）`],
                  ] as const
                ).map(([id, label]) => {
                  const active = (id === 'saved') === guideSaved
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setParams(id === 'saved' ? { sheet: 'spots', for: 'guide', view: 'saved' } : { sheet: 'spots', for: 'guide' }, { replace: true })}
                      className={`min-h-11 rounded-xl border-[3px] border-ink px-1 text-sm font-bold ${active ? 'bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]' : 'bg-white text-ink-soft'}`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            )}
            {!guideSaved && <TierButtons value={listTier} onChange={setListTier} />}
            {guideMode && !guideSaved && (
              <p role="status" className="rounded-xl border-2 border-leaf-600 bg-leaf-50 px-3 py-2 text-sm">
                <span className="mr-1 rounded-md border-2 border-ink bg-white px-1 font-pixel text-xs">AI</span>
                <b>AI観光ガイド</b>：聞きたいスポットの「AIガイドに聞く」を押してください（1日5回まで）。
              </p>
            )}
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-3">
            {guideSaved && <SavedGuideList />}
            {!guideMode && listTier !== 'large' && listTier !== 'medium' && (
              <SmallSpotList
                state={listSmallSpots}
                usingDemoCenter={!position && demoMode}
                locationReady={location.permission === 'granted'}
                claimedToday={claimedToday}
                todayCount={smallTodayCount}
                maxItems={listTier === 'small' ? SMALL_ONLY_LIST_SIZE : undefined}
                emptyMessage={listQuery.trim() ? '近くに、名前が当てはまるお店はありません。' : undefined}
                onShowOnMap={(spot) => {
                  setSheetOpen(false)
                  setFocusPoint({ latitude: spot.latitude, longitude: spot.longitude, at: Date.now() })
                }}
                onDemoArrive={demoMode ? demoArrive : undefined}
              />
            )}
            {!guideSaved && listTier !== 'small' && (
              <>
                {filterCount > 0 && (
                  <p className="rounded-xl bg-mikan-50 px-3 py-2 text-sm">
                    地図の絞り込み中（中・大スポット {filteredSpots.length} か所）。
                    <button type="button" onClick={() => setFilter(EMPTY_FILTER)} className="ml-1 font-bold text-seto-700 underline">
                      解除する
                    </button>
                  </p>
                )}
                {state.status === 'ready' && (
                  <SpotList
                    key={`${listTier ?? 'all'}:${listQuery}`}
                    spots={listSpots}
                    visits={state.data}
                    position={position}
                    onShowOnMap={showSpotOnMap}
                    guideMode={guideMode}
                  />
                )}
              </>
            )}
            <p className="text-xs text-ink-soft">
              地図：© OpenStreetMap contributors。歩きスマホはやめましょう。立入禁止の場所には入らないでください。
            </p>
          </div>
        </section>
      )}
    </div>
  )
}
