import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, ApiError } from '../../api'
import { MikanIcon } from '../../components/CoinBadge'
import { getItem, RARITY_LABELS } from '../../data/items'
import { exchangePrice, exchangeShortfall } from '../../domain/mikanPoints'
import type { TouristSpot } from '../../domain/types'
import { useBalance } from '../../hooks/useBalance'
import { ItemThumbnail } from '../character/ItemThumbnail'
import { playSound } from '../sound/sound'

/**
 * スポットの限定アイテム。訪れたあとに、みかんポイントで交換する（価格はレア度で決まる）。
 * 持っていなければシルエットで見せる。visited：このスポットを訪れたか（チェックイン済みか）
 */
export function SpotItemExchange({ spot, visited }: { spot: TouristSpot; visited: boolean }) {
  const item = getItem(spot.rewardItemId)
  const balanceState = useBalance()
  const [owned, setOwned] = useState<boolean | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null)

  useEffect(() => {
    if (!item) return
    let ignore = false
    api.getInventory().then(
      (inventory) => !ignore && setOwned(inventory.some((i) => i.itemId === item.itemId)),
      () => !ignore && setOwned(false),
    )
    return () => {
      ignore = true
    }
  }, [item])

  if (!item) return null
  const price = exchangePrice(item.rarity)
  const points = balanceState.status === 'loading' ? null : (balanceState.balance?.mikanPoints ?? null)
  const short = points === null ? null : exchangeShortfall(price, points)
  const canExchange = visited && owned === false && short !== null && short.points === 0

  const exchange = async () => {
    setPending(true)
    setMessage(null)
    try {
      const result = await api.exchangeSpotItem(spot.spotId)
      setOwned(true)
      setMessage({ tone: 'good', text: result.exchanged ? `「${item.name}」を ${result.cost.toLocaleString('ja-JP')} みかんポイントで交換しました！` : 'このアイテムはもう持っています。' })
      playSound(result.exchanged ? 'fanfare' : 'tap')
    } catch (e) {
      setMessage({ tone: 'bad', text: e instanceof ApiError ? e.userMessage : '交換できませんでした。もう一度お試しください。' })
      playSound('error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="rounded-xl border-2 border-mikan-300 bg-mikan-50 p-3" data-tour="spot-item">
      <div className="flex items-center gap-3">
        <div className="flex size-24 shrink-0 items-center justify-center rounded-lg border-2 border-ink/20 bg-white">
          {/* まだ持っていない限定アイテムはシルエットで見せる */}
          <span style={owned ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}>
            <ItemThumbnail item={item} size={80} />
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm text-ink-soft">{owned ? '手に入れた限定アイテム' : 'このスポットの限定アイテム'}</p>
          <p className="font-pixel text-xl text-mikan-800">{owned || visited ? item.name : '？？？'}</p>
          <p className="text-sm">
            {RARITY_LABELS[item.rarity]}（{item.rarity}）
          </p>
          {item.artStatus === 'placeholder' && <p className="text-xs text-ink-soft">いまは仮の絵です</p>}
        </div>
      </div>

      {owned ? (
        <Link to="/gacha/wardrobe" className="mt-2 inline-block font-bold text-seto-700 underline">
          着せ替えで身につける
        </Link>
      ) : (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 font-bold">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <MikanIcon size={18} />
              交換：{price.toLocaleString('ja-JP')} みかんポイント
            </span>
            <span className="text-sm font-normal whitespace-nowrap text-ink-soft">（所持 {points === null ? '—' : points.toLocaleString('ja-JP')}）</span>
          </p>
          <button
            type="button"
            onClick={() => void exchange()}
            disabled={!canExchange || pending}
            data-tour="exchange-item"
            className="rpg-button mt-2 w-full bg-mikan-500 text-lg text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-50"
          >
            {pending ? '交換しています…' : 'みかんポイントで交換する'}
          </button>
          <p className="mt-1 text-xs text-ink-soft">
            {!visited
              ? 'このスポットを訪れてチェックインすると、交換できるようになります。'
              : short && short.points > 0
                ? `あと ${short.points.toLocaleString('ja-JP')} ポイント（約 ${short.steps.toLocaleString('ja-JP')} 歩）で交換できます。みかんポイントは100歩で1たまります。`
                : '一度交換すると、ずっと着せ替えに使えます。'}
          </p>
        </>
      )}
      {message && (
        <p role="status" className={`mt-2 rounded-lg p-2 text-sm font-bold ${message.tone === 'good' ? 'bg-leaf-50 text-leaf-700' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </p>
      )}
    </div>
  )
}
