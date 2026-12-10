import { Link } from 'react-router'
import { TierBadge } from '../../components/TierMikans'
import { PixelArt } from '../../components/PixelArt'
import { Card, ProgressBar } from '../../components/ui'
import { getItem } from '../../data/items'
import { SPOTS } from '../../data/spots'
import type { SmallSpotActivity } from '../../api'
import type { TouristSpot, Visit } from '../../domain/types'
import { REGIONS } from '../../domain/spotCategories'
import { SPOT_TIERS } from '../../domain/spotTiers'
import { ItemThumbnail } from '../character/ItemThumbnail'
import { SPOT_OBJECT_SIZE, spotObject } from '../map/spotObjects'

/** 未訪問のものは、形だけ（シルエット）を見せる */
const SILHOUETTE = { filter: 'brightness(0)', opacity: 0.22 }

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric' }).format(new Date(iso))

/** 市町ごとにまとめる（市町コードの順。番号はスポットの登録順） */
function groupByMunicipality(spots: readonly TouristSpot[]) {
  const groups = new Map<string, { name: string; region: string; spots: { spot: TouristSpot; no: number }[] }>()
  spots.forEach((spot, index) => {
    const group = groups.get(spot.municipalityCode) ?? { name: spot.municipality, region: spot.region ?? '', spots: [] }
    group.spots.push({ spot, no: index + 1 })
    groups.set(spot.municipalityCode, group)
  })
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, group]) => group)
}

/** 訪問済みのしるし（はんこ風） */
function Stamp({ verified }: { verified: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1 right-1 flex size-14 rotate-12 flex-col items-center justify-center rounded-full border-[3px] border-red-600 bg-white/90 font-pixel leading-none text-red-600"
    >
      <span className="text-lg">訪問</span>
      <span className="text-[0.6rem]">{verified ? 'GPS' : 'テスト'}</span>
    </span>
  )
}

function ZukanCard({ spot, no, visit }: { spot: TouristSpot; no: number; visit: Visit | undefined }) {
  const reward = getItem(spot.rewardItemId)
  const object = spotObject(spot)
  return (
    <li>
      <Link
        to={`/adventure/spots/${spot.spotId}`}
        state={{ back: { to: '/mypage/zukan', label: '図鑑へもどる' } }}
        className={`relative flex h-full flex-col rounded-2xl border-[3px] p-3 ${
          visit ? 'border-ink bg-white shadow-[0_4px_0_0_var(--color-ink)]' : 'border-dashed border-ink/30 bg-cream'
        }`}
      >
        {visit && <Stamp verified={visit.verified} />}
        <p className="flex items-center gap-1.5 font-pixel text-sm text-ink-soft">
          No.{String(no).padStart(3, '0')}
          <TierBadge tier={spot.tier} short className="font-sans text-[0.65rem]" />
        </p>
        <div
          className={`mx-auto mt-1 flex size-24 items-center justify-center rounded-2xl ${visit ? 'bg-seto-50' : 'bg-white/60'}`}
          style={visit ? undefined : SILHOUETTE}
        >
          <PixelArt width={SPOT_OBJECT_SIZE} height={SPOT_OBJECT_SIZE} layers={[object.layer]} style={{ width: 80, height: 80 }} />
        </div>
        <p className="mt-2 text-center font-pixel text-lg">{visit ? spot.name : '？？？'}</p>
        <p className="text-center text-sm text-ink-soft">
          {spot.municipality}・{object.label}
        </p>
        {visit ? (
          <div className="mt-2 rounded-xl bg-mikan-50 p-2 text-sm">
            <p>訪問日：{formatDate(visit.visitedAt)}</p>
            <div className="mt-1 flex items-center gap-2">
              {reward && <ItemThumbnail item={reward} size={36} />}
              <span>
                獲得：<span className="font-bold text-mikan-800">{reward ? reward.name : `${SPOT_TIERS[spot.tier].firstCoins}コイン`}</span>
                {reward?.artStatus === 'placeholder' && <span className="block text-[0.65rem] text-ink-soft">（仮の絵）</span>}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-2 rounded-xl bg-white/70 p-2 text-sm text-ink-soft">
            <p>ヒント：{spot.tags.join('・')}</p>
            <div className="mt-1 flex items-center gap-2">
              {reward && <span style={SILHOUETTE}><ItemThumbnail item={reward} size={36} /></span>}
              <span>{reward ? '限定アイテムあり' : `${SPOT_TIERS[spot.tier].firstCoins}コイン`}</span>
            </div>
          </div>
        )}
      </Link>
    </li>
  )
}

const percent = (n: number, total: number) => (total === 0 ? 0 : Math.floor((n / total) * 100))

function SummaryNumber({ label, value, total }: { label: string; value: number; total?: number }) {
  return (
    <div className="rounded-xl bg-white/80 px-2 py-1.5 text-center">
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="font-pixel text-lg">
        {value}
        {total !== undefined && <span className="text-sm"> / {total}</span>}
      </p>
    </div>
  )
}

/**
 * 愛媛冒険図鑑。中・大スポットは市町ごとのコレクション（未訪問はシルエット）、
 * 小スポットは数が多く増減するため、収集率に入れず「訪問の実績」として別に出す。
 * 収集率は、いまチェックインできるスポット（SPOTS）の数から毎回計算するので、スポットが増えても正しく出る
 */
export function AdventureZukan({
  visits,
  ownedItemIds,
  smallActivity,
}: {
  visits: readonly Visit[]
  ownedItemIds?: ReadonlySet<string>
  smallActivity?: SmallSpotActivity | null
}) {
  const byId = new Map(visits.map((visit) => [visit.spotId, visit]))
  const visitedCount = SPOTS.filter((spot) => byId.has(spot.spotId)).length
  const complete = visitedCount === SPOTS.length
  const groups = groupByMunicipality(SPOTS)
  const large = SPOTS.filter((s) => s.tier === 'large')
  const medium = SPOTS.filter((s) => s.tier === 'medium')
  const withItem = SPOTS.filter((s) => s.rewardItemId)
  const itemsOwned = ownedItemIds ? withItem.filter((s) => ownedItemIds.has(s.rewardItemId!)).length : withItem.filter((s) => byId.has(s.spotId)).length
  const visitedMunicipalities = groups.filter((g) => g.spots.some(({ spot }) => byId.has(spot.spotId))).length

  return (
    <div className="space-y-4">
      <Card className={complete ? 'bg-leaf-50' : 'bg-mikan-50'} tour="zukan-summary">
        <div className="flex items-end justify-between gap-2">
          <h2 className="font-pixel text-xl">愛媛冒険図鑑</h2>
          <p className="font-pixel text-2xl">
            {percent(visitedCount, SPOTS.length)}
            <span className="text-base">%</span>
          </p>
        </div>
        <div className="mt-2">
          <ProgressBar value={visitedCount / SPOTS.length} label="図鑑の完成度（中・大スポット）" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <SummaryNumber label="訪れた市町" value={visitedMunicipalities} total={groups.length} />
          <SummaryNumber label="大スポット" value={large.filter((s) => byId.has(s.spotId)).length} total={large.length} />
          <SummaryNumber label="中スポット" value={medium.filter((s) => byId.has(s.spotId)).length} total={medium.length} />
          <SummaryNumber label="限定アイテム" value={itemsOwned} total={withItem.length} />
        </div>
        <p className="mt-2 text-sm">
          {complete
            ? 'すべてのスポットを訪れました！ 新しいスポットの追加をお楽しみに。'
            : `あと ${SPOTS.length - visitedCount} か所で図鑑が完成します。「冒険」の地図でスポットをめぐってみよう。`}
        </p>
      </Card>

      <Card className="bg-leaf-50">
        <h2 className="font-pixel text-lg">ふだんのおさんぽ（小スポット）</h2>
        <p className="mt-1 text-sm">近くのお店や公園などの小スポットは、数が多いので図鑑の完成度とは別に数えます。</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <SummaryNumber label="訪れた回数" value={smallActivity?.totalVisits ?? 0} />
          <SummaryNumber label="行った場所" value={smallActivity?.distinctPlaces ?? 0} />
          <SummaryNumber label="今週" value={smallActivity?.thisWeek ?? 0} />
        </div>
      </Card>

      {REGIONS.map((region) => {
        const regionGroups = groups.filter((g) => g.region === region)
        if (regionGroups.length === 0) return null
        return (
          <section key={region} aria-label={`${region}のスポット`} className="space-y-2">
            <h2 className="font-pixel text-xl">{region}</h2>
            {regionGroups.map((group) => {
              const visitedInGroup = group.spots.filter(({ spot }) => byId.has(spot.spotId)).length
              const done = visitedInGroup === group.spots.length
              return (
                <details key={group.name} open={visitedInGroup > 0} className="rounded-2xl border-2 border-ink/20 bg-white/60 p-2">
                  <summary className="flex cursor-pointer items-center justify-between gap-2 px-1 py-1">
                    <span className="font-pixel text-lg">{group.name}</span>
                    <span className={`rounded-full border-2 px-2 text-sm font-bold ${done ? 'border-leaf-600 bg-leaf-100 text-leaf-700' : 'border-ink/30 bg-white'}`}>
                      {visitedInGroup} / {group.spots.length}（{percent(visitedInGroup, group.spots.length)}%）
                    </span>
                  </summary>
                  <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {group.spots.map(({ spot, no }) => (
                      <ZukanCard key={spot.spotId} spot={spot} no={no} visit={byId.get(spot.spotId)} />
                    ))}
                  </ul>
                </details>
              )
            })}
          </section>
        )
      })}
      <p className="text-xs text-ink-soft">スポットの場所：© OpenStreetMap contributors。説明は各市町・施設の公式情報をもとにしています。</p>
    </div>
  )
}
