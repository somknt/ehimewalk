import { useEffect, useRef, useState } from 'react'
import { TierMikans } from '../../components/TierMikans'
import { Link } from 'react-router'
import { api, ApiError, type CheckInResult, type SmallSpotCheckInResult } from '../../api'
import { PixelArt } from '../../components/PixelArt'
import { getItem } from '../../data/items'
import type { PositionReading } from '../../domain/checkin'
import { exchangePrice } from '../../domain/mikanPoints'
import { formatNextReward, repeatRuleText, SPOT_TIERS, TIER_STYLES, tierRewardText } from '../../domain/spotTiers'
import type { SpotTier } from '../../domain/types'
import { SHOP_OBJECT, SPOT_OBJECT_SIZE, spotObject } from '../map/spotObjects'
import { playSound } from '../sound/sound'
import type { ArrivalTarget } from './arrival'

const formatM = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`)

type Outcome = { tone: 'good' | 'info' | 'bad'; title: string; detail?: string }

function registeredOutcome(r: CheckInResult, tier: SpotTier, rewardItemId: string | null): Outcome {
  if (r.status === 'too_far') return { tone: 'bad', title: `まだ少し離れています（約${formatM(r.distanceM)}）`, detail: `約${formatM(r.allowedM)}以内に近づいてください。` }
  if (r.status === 'low_accuracy') return { tone: 'bad', title: '位置の誤差が大きすぎます', detail: '屋外で少し待ってから、もう一度お試しください。' }
  // 限定アイテムは、はじめて訪れると、みかんポイントで交換できるようになる
  const item = r.firstVisit ? getItem(rewardItemId) : undefined
  if (r.rewardCoins === 0) {
    const next = formatNextReward(r.nextRewardAt)
    return { tone: 'info', title: 'コインは受け取り済みです', detail: `${repeatRuleText(tier)}。${next ? `次は ${next}。` : ''}` }
  }
  return {
    tone: 'good',
    title: `チェックイン成功！ +${r.rewardCoins}コイン`,
    detail: item
      ? `限定アイテム「${item.name}」を、${exchangePrice(item.rarity).toLocaleString('ja-JP')}みかんポイントで交換できるようになりました（くわしい情報から）。`
      : r.firstVisit
        ? 'はじめての訪問です。図鑑に登録しました。'
        : '再獲得のコインを受け取りました。',
  }
}

function smallOutcome(r: SmallSpotCheckInResult): Outcome {
  if (r.status === 'too_far') return { tone: 'bad', title: `まだ少し離れています（約${formatM(r.distanceM)}）`, detail: `お店から約${formatM(r.allowedM)}以内に近づいてください。` }
  if (r.status === 'low_accuracy') return { tone: 'bad', title: '位置の誤差が大きすぎます', detail: '屋外で少し待ってから、もう一度お試しください。' }
  if (r.status === 'limit_reached') return { tone: 'info', title: `今日の小スポットは${r.dailyLimit}か所まで受け取りました`, detail: 'また明日、近くのお店をめぐってみよう。' }
  if (r.alreadyToday) {
    const next = formatNextReward(r.nextRewardAt)
    return { tone: 'info', title: 'このお店のコインは受け取り済みです', detail: `同じお店は${SPOT_TIERS.small.repeatMinHours}時間あけるとまた受け取れます。${next ? `次は ${next}。` : ''}` }
  }
  return { tone: 'good', title: `チェックイン成功！ +${r.rewardCoins}コイン`, detail: `今日の小スポット ${r.todayCount} / ${r.dailyLimit}` }
}

/**
 * スポットに着いたときの知らせ（「小スポットに到着！」など）。ボタンでチェックインしてコインを受け取る。
 * position が null（デモ）のときは、現地にいるものとしてチェックインする
 */
export function ArrivalBanner({
  target,
  position,
  onClose,
  onCheckedIn,
  autoCheckIn = false,
}: {
  target: ArrivalTarget
  position: PositionReading | null
  onClose: () => void
  onCheckedIn: () => void
  /** 開いたらすぐチェックインする（地図の円の中のスポットをタップしたとき） */
  autoCheckIn?: boolean
}) {
  const [pending, setPending] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const tier = SPOT_TIERS[target.tier]
  const style = TIER_STYLES[target.tier]
  const demo = position === null

  // 着いた音（すぐチェックインするときは、結果の音だけ）
  useEffect(() => {
    if (!autoCheckIn) playSound('arrive')
  }, [autoCheckIn])

  const checkIn = async () => {
    setPending(true)
    try {
      const here = position ?? { latitude: 0, longitude: 0, accuracyM: 0 }
      if (target.tier === 'small') {
        const r = await api.checkInSmallSpot({ spot: target.spot, ...here, demoLocation: demo })
        const o = smallOutcome(r)
        setOutcome(o)
        playSound(o.tone === 'good' ? 'success' : o.tone === 'bad' ? 'error' : 'tap')
      } else {
        const r = await api.checkIn({ spotId: target.spot.spotId, ...here, via: 'list', demoLocation: demo })
        const o = registeredOutcome(r, target.tier, target.spot.rewardItemId)
        setOutcome(o)
        playSound(o.tone === 'good' ? (r.status === 'success' && r.firstVisit && target.tier === 'large' ? 'fanfare' : 'success') : o.tone === 'bad' ? 'error' : 'tap')
      }
      onCheckedIn()
    } catch (e) {
      setOutcome({ tone: 'bad', title: e instanceof ApiError ? e.userMessage : 'チェックインできませんでした。もう一度お試しください。' })
      playSound('error')
    } finally {
      setPending(false)
    }
  }

  // 地図でタップしたときは、開いたらすぐ 1 回だけチェックインする（開発中の StrictMode で 2 回呼ばれないよう ref で守る）
  const started = useRef(false)
  const checkInRef = useRef(checkIn)
  useEffect(() => {
    checkInRef.current = checkIn
  })
  useEffect(() => {
    if (!autoCheckIn || started.current) return
    started.current = true
    void checkInRef.current()
  }, [autoCheckIn])

  const art = target.tier === 'small' ? SHOP_OBJECT : spotObject(target.spot).layer

  return (
    <section
      aria-live="assertive"
      aria-label={`${tier.label}に到着`}
      data-tour={autoCheckIn ? 'arrival-checkin' : undefined}
      className={`overflow-hidden rounded-2xl border-[3px] border-ink bg-white shadow-[0_4px_0_0_var(--color-ink)] motion-safe:animate-[arrive_0.4s_ease-out]`}
    >
      <div className={`flex items-center gap-3 px-4 py-3 text-white ${style.banner}`}>
        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border-[3px] border-ink bg-white">
          <PixelArt width={SPOT_OBJECT_SIZE} height={SPOT_OBJECT_SIZE} layers={[art]} style={{ width: 40, height: 40 }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-pixel text-xl leading-tight whitespace-nowrap [text-shadow:2px_2px_0_var(--color-ink)] min-[420px]:text-2xl">
            <span className="rounded-md bg-white/90 px-1 py-0.5 [text-shadow:none]">
              <TierMikans tier={target.tier} size={16} />
            </span>
            到着！
          </p>
          <p className="truncate font-bold [text-shadow:1px_1px_0_var(--color-ink)]">
            {target.spot.name}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="閉じる" className="size-10 shrink-0 rounded-full text-2xl font-bold [text-shadow:1px_1px_0_var(--color-ink)]">
          ×
        </button>
      </div>
      <div className="space-y-2 p-4">
        <p className="text-sm">{tierRewardText(target.tier)}</p>
        {demo && <p className="text-xs font-bold text-seto-700">テスト：その場にいるものとしてチェックインします（現地確認なしの記録になります）</p>}
        {outcome ? (
          <p
            role="status"
            className={`rounded-xl border-[3px] p-3 ${
              outcome.tone === 'good' ? 'border-leaf-600 bg-leaf-50 text-leaf-700' : outcome.tone === 'bad' ? 'border-red-700 bg-red-50 text-red-800' : 'border-ink/30 bg-cream'
            }`}
          >
            <span className="block font-pixel text-lg">{outcome.title}</span>
            {outcome.detail && <span className="mt-1 block text-sm text-ink">{outcome.detail}</span>}
          </p>
        ) : (
          <button
            type="button"
            data-sound="none"
            data-tour={autoCheckIn ? undefined : 'arrival-checkin'}
            onClick={() => void checkIn()}
            disabled={pending}
            className={`rpg-button min-h-14 w-full text-xl text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60 ${style.banner}`}
          >
            {pending ? '確認しています…' : 'チェックインしてコインを受け取る'}
          </button>
        )}
        {target.tier !== 'small' && (
          <Link to={`/adventure/spots/${target.spot.spotId}`} className="inline-block text-sm font-bold text-seto-700 underline">
            {target.spot.name}のくわしい情報
          </Link>
        )}
      </div>
    </section>
  )
}
