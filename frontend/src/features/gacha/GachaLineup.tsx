// 排出アイテム：通常ガチャで出るアイテムを、レア度ごとのタブ（左右のスワイプでも切り替え）にドット絵で並べる。
// ウルトラレア（SSR）は、持っていなければ黒い影だけ（形は分かるが、色や模様は分からない）。名前は出す
import { useState } from 'react'
import { Tabs } from '../../components/Tabs'
import { RarityBadge } from '../../components/ui'
import { NORMAL_GACHA_POOL, RARITY_LABELS, type ItemMaster } from '../../data/items'
import { RARITY_ORDER } from '../../domain/gacha'
import type { Rarity } from '../../domain/types'
import { ItemThumbnail } from '../character/ItemThumbnail'
import { SLOT_LABELS } from '../wardrobe/slots'

/** 影：真っ黒に塗る（形だけ見せる） */
const SILHOUETTE = { filter: 'brightness(0)', opacity: 0.85 }

/** まだ持っていないウルトラレアは影にする */
const isHiddenInLineup = (item: ItemMaster, owned: ReadonlySet<string>) => item.rarity === 'SSR' && !owned.has(item.itemId)

/** 上からウルトラレア → ノーマル */
const RARITIES = [...RARITY_ORDER].reverse() as Rarity[]
const itemsOf = (rarity: Rarity) => NORMAL_GACHA_POOL.filter((item) => item.rarity === rarity)

function LineupItem({ item, owned }: { item: ItemMaster; owned: ReadonlySet<string> }) {
  const hidden = isHiddenInLineup(item, owned)
  const have = owned.has(item.itemId)
  return (
    <li className={`flex flex-col items-center gap-0.5 rounded-xl border-2 p-1.5 text-center ${have ? 'border-leaf-600 bg-leaf-50' : 'border-ink/15 bg-white'}`}>
      <span
        className="flex size-12 items-center justify-center sm:size-14"
        style={hidden ? SILHOUETTE : undefined}
        role="img"
        aria-label={hidden ? `${item.name}の影（手に入れると絵が見られます）` : item.name}
      >
        <ItemThumbnail item={item} size={48} />
      </span>
      <span className="text-[0.7rem] leading-tight font-bold break-all sm:text-xs">{item.name}</span>
      <span className="text-[0.6rem] leading-tight text-ink-soft">
        {SLOT_LABELS[item.category]}
        {have && <span className="block font-bold text-leaf-700">持っている</span>}
      </span>
    </li>
  )
}

export function GachaLineup({ owned }: { owned: ReadonlySet<string> }) {
  const [rarity, setRarity] = useState<Rarity>('SSR')
  const total = NORMAL_GACHA_POOL.length
  const haveCount = NORMAL_GACHA_POOL.filter((item) => owned.has(item.itemId)).length
  const tabs = RARITIES.map((r) => ({
    id: r,
    label: (
      <span className="inline-flex flex-col items-center leading-tight" aria-label={`${RARITY_LABELS[r]} ${itemsOf(r).length}種`}>
        <RarityBadge rarity={r} />
        <span className="text-xs font-normal">{itemsOf(r).length}種</span>
      </span>
    ),
  }))
  const items = itemsOf(rarity)
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        持っている：{haveCount} / {total}種。ウルトラレアは、手に入れるまで影だけが見えます。左右にスワイプしても切り替えられます。
      </p>
      <Tabs label="レア度" tabs={tabs} active={rarity} onChange={setRarity} swipeable tour="lineup-tab">
        <h2 className="mb-2 font-bold">
          {RARITY_LABELS[rarity]}
          <span className="ml-2 text-sm font-normal text-ink-soft">{items.length}種</span>
        </h2>
        <ul className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:grid-cols-6" aria-label={`${RARITY_LABELS[rarity]}のアイテム`}>
          {items.map((item) => (
            <LineupItem key={item.itemId} item={item} owned={owned} />
          ))}
        </ul>
      </Tabs>
    </div>
  )
}
