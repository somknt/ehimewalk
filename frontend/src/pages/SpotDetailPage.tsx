import { useEffect, useState } from 'react'
import { testTools } from '../features/admin/testMode'
import { TierBadge } from '../components/TierMikans'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { api, type CheckInResult, type SpotStatus } from '../api'
import { DirectionsLink } from '../components/DirectionsLink'
import { Tabs } from '../components/Tabs'
import { Badge, Card, CardTitle, ErrorMessage, LoadingCards } from '../components/ui'
import { getItem } from '../data/items'
import { exchangePrice } from '../domain/mikanPoints'
import { getSpot } from '../data/spots'
import { MAX_ACCEPTABLE_ACCURACY_M } from '../domain/checkin'
import { categoryLabel, spotCategory } from '../domain/spotCategories'
import { formatNextReward, SPOT_TIERS, tierRewardText } from '../domain/spotTiers'
import type { TouristSpot, Visit } from '../domain/types'
import { getCurrentPosition } from '../features/geo/getCurrentPosition'
import { AiGuideCard } from '../features/spots/AiGuideCard'
import { SpotItemExchange } from '../features/spots/SpotItemExchange'
import { playSound } from '../features/sound/sound'
import { useAction } from '../hooks/useAction'
import { useAsyncData } from '../hooks/useAsyncData'
import { NotFoundPage } from './NotFoundPage'
import { PixelArt } from '../components/PixelArt'
import { SPOT_OBJECT_SIZE, spotObject } from '../features/map/spotObjects'

const formatKm = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`)

function CheckInResultMessage({ result, spot }: { result: CheckInResult; spot: TouristSpot }) {
  if (result.status === 'success') {
    const item = getItem(spot.rewardItemId)
    const label = SPOT_TIERS[result.tier].label
    // チェックインできたら、スポットの絵がクルンと回る（地図でタップしたときと同じ演出）
    const art = (
      <span className="mx-auto mb-2 flex size-16 items-center justify-center rounded-xl border-[3px] border-ink bg-white">
        <PixelArt width={SPOT_OBJECT_SIZE} height={SPOT_OBJECT_SIZE} layers={[spotObject(spot).layer]} className="spot-spin-once" style={{ width: 44, height: 44 }} />
      </span>
    )
    return result.firstVisit ? (
      <div role="status" className="rounded-xl border-[3px] border-leaf-600 bg-leaf-50 p-3">
        {art}
        <p className="font-pixel text-xl text-leaf-700">{label}に到着！ チェックイン成功！</p>
        <p className="mt-1 font-bold">+{result.rewardCoins}コイン</p>
        {item && (
          <p className="mt-1">
            限定アイテム「{item.name}」を、{exchangePrice(item.rarity).toLocaleString('ja-JP')}みかんポイントで交換できるようになりました（上の「みかんポイントで交換する」）。
          </p>
        )}
        {result.visit.via === 'ai_quest' && <p className="mt-1 text-sm">AIクエストからの訪問として記録しました。</p>}
      </div>
    ) : (
      <div role="status" className="rounded-xl bg-leaf-50 p-3 font-bold text-leaf-700">
        {art}
        <p>
          {label}に到着！ また来てくれたね！
          {result.rewardCoins > 0 ? ` 再獲得の +${result.rewardCoins}コインを受け取りました。` : ' 再獲得のコインは、まだ受け取れません。'}
        </p>
        {formatNextReward(result.nextRewardAt) && (
          <p className="mt-1 text-sm font-normal text-ink">次にコインを受け取れるのは {formatNextReward(result.nextRewardAt)}</p>
        )}
      </div>
    )
  }
  if (result.status === 'too_far') {
    return (
      <p role="status" className="rounded-xl bg-mikan-50 p-3">
        スポットまで約{formatKm(result.distanceM)}離れています（チェックインできる範囲：約{formatKm(result.allowedM)}以内）。
      </p>
    )
  }
  return (
    <p role="status" className="rounded-xl bg-mikan-50 p-3">
      位置情報の誤差が大きすぎます（約{formatKm(Math.round(result.accuracyM))}）。屋外で少し待ってから、もう一度お試しください。
    </p>
  )
}

function CheckInCard({
  spot,
  visit,
  onVisited,
}: {
  spot: TouristSpot
  visit: Visit | undefined
  onVisited: (visit: Visit) => void
}) {
  const [params] = useSearchParams()
  const via = params.get('via') === 'ai_quest' ? 'ai_quest' : 'list'
  const questId = params.get('questId') ?? undefined
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [status, setStatus] = useState<SpotStatus | null>(null)
  const inactive = spot.isActive === false

  // いま受け取れる報酬（初回か再獲得か、次はいつか）。チェックインのあとも読み直す
  useEffect(() => {
    if (inactive) return
    let alive = true
    api.getSpotStatuses([spot.spotId]).then(
      (list) => {
        if (alive) setStatus(list.find((s) => s.spotId === spot.spotId) ?? null)
      },
      () => undefined,
    )
    return () => {
      alive = false
    }
  }, [spot.spotId, inactive, result])

  const checkIn = useAction(async (demoLocation: boolean) => {
    const position = demoLocation ? { latitude: 0, longitude: 0, accuracyM: 0 } : await getCurrentPosition()
    const res = await api.checkIn({ spotId: spot.spotId, ...position, via, questId, demoLocation })
    setResult(res)
    // はじめての訪問はファンファーレ、2 回目以降は短い音、範囲の外などは失敗の音
    playSound(res.status === 'success' ? (res.firstVisit ? 'fanfare' : 'success') : 'error')
    if (res.status === 'success') onVisited(res.visit)
  })

  return (
    <Card>
      <CardTitle aside={visit ? <Badge tone="leaf">訪問済み</Badge> : <Badge tone="gray">未訪問</Badge>}>チェックイン</CardTitle>
      {via === 'ai_quest' && (
        <p className="mb-3 rounded-lg bg-seto-50 px-3 py-2 text-sm">AIクエストから来ました。チェックインするとAI経由の訪問として記録します。</p>
      )}
      {inactive && (
        <p className="mb-3 rounded-lg bg-mikan-50 px-3 py-2 font-bold text-mikan-800">
          このスポットは、いまは休館などのためチェックインできません。
        </p>
      )}
      {/* 限定アイテム：訪れたあと、みかんポイントで交換する */}
      <SpotItemExchange spot={spot} visited={Boolean(visit)} />
      <p className="mt-2 rounded-lg bg-mikan-50 px-3 py-2 text-sm font-bold text-mikan-800">{tierRewardText(spot.tier)}</p>
      {!result && status && !status.firstReward && (
        <p className="mt-1 text-sm">
          {status.claimable
            ? `いま行くと、再獲得の ${status.rewardCoins}コインを受け取れます。`
            : `再獲得のコインは ${formatNextReward(status.nextRewardAt) ?? 'もう少しあとから'}受け取れます。`}
        </p>
      )}
      {result?.status === 'success' && formatNextReward(result.nextRewardAt) && (
        <p className="mt-1 text-sm">次に再獲得できるのは {formatNextReward(result.nextRewardAt)}</p>
      )}
      {!inactive && (
        <p className="mt-3 text-sm">
          スポットから約{spot.checkinRadiusM}m以内（GPSの誤差を少し考慮します）でチェックインできます。
        </p>
      )}
      <button
        type="button"
        onClick={() => void checkIn.run(false)}
        disabled={checkIn.pending || inactive}
        className="rpg-button mt-3 w-full bg-mikan-500 text-xl text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60"
      >
        {checkIn.pending ? '位置を確認しています…' : '現在地でチェックインする'}
      </button>
      {/* テスト用のチェックインは、管理者がテスト用の操作を画面に出したときだけ（サーバー側でも管理者かを確かめる） */}
      {testTools() !== null && (
        <button
          type="button"
          onClick={() => void checkIn.run(true)}
          disabled={checkIn.pending || inactive}
          data-tour="demo-checkin"
          className="rpg-button mt-2 w-full bg-white text-base disabled:opacity-60"
        >
          テスト：現地にいるものとしてチェックイン
        </button>
      )}
      {checkIn.error && (
        <p role="alert" className="mt-3 text-sm font-bold text-red-700">
          {checkIn.error}
        </p>
      )}
      {result && (
        <div className="mt-3">
          <CheckInResultMessage result={result} spot={spot} />
        </div>
      )}
      <p className="mt-3 text-xs text-ink-soft">
        位置情報はボタンを押したときに1回だけ取得し、判定に使ったあとは保存しません。精度が{MAX_ACCEPTABLE_ACCURACY_M}mより悪いときは判定しません。
        {testTools() !== null && 'テスト用のチェックインは、現地確認なしの記録として区別されます。'}
      </p>
    </Card>
  )
}

const loadVisits = () => api.getVisits()

/** 戻る先（ほかの画面から state で渡す。AI 散策プラン・AI 観光ガイドの一覧から来たときは、そこへ戻る） */
export interface SpotBackLink {
  to: string
  label: string
}
const DEFAULT_BACK: SpotBackLink = { to: '/adventure', label: '冒険へもどる' }
const isBackLink = (v: unknown): v is SpotBackLink =>
  typeof v === 'object' && v !== null && typeof (v as SpotBackLink).to === 'string' && (v as SpotBackLink).to.startsWith('/') && typeof (v as SpotBackLink).label === 'string'

/** スポットの画面の 3 つのページ（タブ。左右のスワイプでも切り替え）。はじめは AI ガイド */
const SPOT_TABS = [
  { id: 'guide', label: 'AIガイド' },
  { id: 'checkin', label: 'チェックイン' },
  { id: 'info', label: 'くわしく' },
] as const
type SpotTab = (typeof SPOT_TABS)[number]['id']
const toSpotTab = (value: string | null): SpotTab => SPOT_TABS.find((t) => t.id === value)?.id ?? 'guide'

export function SpotDetailPage() {
  const { spotId = '' } = useParams()
  const spot = getSpot(spotId)
  const [search, setSearch] = useSearchParams()
  // 地図の「AI観光ガイド」から来たとき（?guide=1）は、AI ガイドにすぐ聞く
  const autoGuide = search.get('guide') === '1'
  const tab = toSpotTab(search.get('tab'))
  const location = useLocation()
  const back = isBackLink((location.state as { back?: unknown } | null)?.back) ? (location.state as { back: SpotBackLink }).back : DEFAULT_BACK
  const { state, reload } = useAsyncData(loadVisits)
  // チェックイン直後の訪問記録。再読み込みせずに表示へ反映する（結果メッセージを消さないため）
  const [justVisited, setJustVisited] = useState<Visit | null>(null)

  if (!spot) return <NotFoundPage />

  const visit =
    (justVisited?.spotId === spot.spotId ? justVisited : undefined) ??
    (state.status === 'ready' ? state.data.find((v) => v.spotId === spot.spotId) : undefined)
  const nearby = spot.nearbySpotIds.map(getSpot).filter((s): s is TouristSpot => Boolean(s))
  const mapUrl = `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `${spot.latitude},${spot.longitude}` })}`
  // タブを変えても、AI クエストから来た目印（via・questId）は残す。戻る先（state）も残す
  const changeTab = (next: SpotTab) => {
    const params = new URLSearchParams(search)
    params.delete('guide')
    if (next === 'guide') params.delete('tab')
    else params.set('tab', next)
    setSearch(params, { replace: true, state: location.state })
  }

  return (
    <div className="space-y-3">
      <Link to={back.to} className="inline-block font-bold text-seto-700 underline">
        ← {back.label}
      </Link>

      {/* いつも見える小さな見出し（名前・位・訪問）と道案内 */}
      <Card className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
              <TierBadge tier={spot.tier} />
              {categoryLabel(spotCategory(spot))}・{spot.municipality}
            </p>
            <h1 className="font-pixel text-xl leading-tight break-all">{spot.name}</h1>
          </div>
          {visit ? <Badge tone="leaf">訪問済み</Badge> : <Badge tone="gray">未訪問</Badge>}
        </div>
        <DirectionsLink destination={spot} name={spot.name} className="mt-2 w-full bg-seto-500 text-base text-white [text-shadow:1px_1px_0_var(--color-ink)]" />
        <p className="mt-1 text-[0.7rem] leading-snug text-ink-soft">Googleマップ（外部のアプリ）で開きます。送るのは行き先の位置だけで、現在地は送りません。</p>
      </Card>

      <Tabs label="スポットの切り替え" tabs={SPOT_TABS} active={tab} onChange={changeTab} tour="spot-tab" swipeable>
        {tab === 'guide' && <AiGuideCard spotId={spot.spotId} autoAsk={autoGuide} />}
        {tab === 'checkin' && (
          <>
            {state.status === 'loading' && <LoadingCards count={1} />}
            {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
            {state.status === 'ready' && <CheckInCard key={spot.spotId} spot={spot} visit={visit} onVisited={setJustVisited} />}
          </>
        )}
        {tab === 'info' && (
          <div className="grid gap-3 md:grid-cols-2 md:items-start">
            <Card>
              <div className="flex flex-wrap gap-1.5">
                {spot.tags.map((tag) => (
                  <Badge key={tag} tone="seto">
                    {tag}
                  </Badge>
                ))}
              </div>
              <p className="mt-2">{spot.description}</p>
              <p className="mt-2 text-sm text-ink-soft">所在地：{spot.address}</p>
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="rpg-button mt-3 w-full bg-white text-base">
                地図で場所を見る
              </a>

            </Card>
            <div className="space-y-3">
              {nearby.length > 0 && (
                <Card>
                  <CardTitle>周辺のスポット</CardTitle>
                  <ul className="space-y-2">
                    {nearby.map((s) => (
                      <li key={s.spotId}>
                        <Link to={`/adventure/spots/${s.spotId}`} state={location.state} className="font-bold text-seto-700 underline">
                          {s.name}
                        </Link>
                        <span className="ml-2 text-sm text-ink-soft">{s.municipality}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <Card>
                <CardTitle>情報源</CardTitle>
                <ul className="space-y-1 text-sm">
                  {spot.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-seto-700 underline">
                        {source.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
              <p className="text-sm text-ink-soft">
                歩きスマホはやめましょう。立入禁止の場所には入らず、施設の開館時間やルールを守って楽しんでください。写真は権利を確認してから掲載します。
              </p>
            </div>
          </div>
        )}
      </Tabs>
    </div>
  )
}
