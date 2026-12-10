// 排出アイテム：通常ガチャで出るアイテムを、レア度ごとにドット絵で並べる。
// ウルトラレア（SSR）は、持っていなければ黒い影だけ（形は分かるが、色や模様は分からない）。名前は出す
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

function LineupItem({ item, owned }: { item: ItemMaster; owned: ReadonlySet<string> }) {
  const hidden = isHiddenInLineup(item, owned)
  const have = owned.has(item.itemId)
  return (
    <li className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center ${have ? 'border-leaf-600 bg-leaf-50' : 'border-ink/15 bg-white'}`}>
      <span
        className="flex size-14 items-center justify-center"
        style={hidden ? SILHOUETTE : undefined}
        role="img"
        aria-label={hidden ? `${item.name}の影（手に入れると絵が見られます）` : item.name}
      >
        <ItemThumbnail item={item} size={56} />
      </span>
      <span className="text-xs leading-tight font-bold break-all">{item.name}</span>
      <span className="text-[0.65rem] text-ink-soft">
        {SLOT_LABELS[item.category]}
        {have && <span className="ml-1 font-bold text-leaf-700">持っている</span>}
      </span>
    </li>
  )
}

export function GachaLineup({ owned }: { owned: ReadonlySet<string> }) {
  const total = NORMAL_GACHA_POOL.length
  const haveCount = NORMAL_GACHA_POOL.filter((item) => owned.has(item.itemId)).length
  // 上からウルトラレア → ノーマル
  const groups = [...RARITY_ORDER].reverse().map((rarity: Rarity) => ({ rarity, items: NORMAL_GACHA_POOL.filter((item) => item.rarity === rarity) }))
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">
        ガチャで出るアイテムの一覧です（持っている：{haveCount} / {total}種）。ウルトラレアは、手に入れるまで影だけが見えます。
      </p>
      {groups.map(({ rarity, items }) => (
        <section key={rarity} aria-labelledby={`lineup-${rarity}`}>
          <h3 id={`lineup-${rarity}`} className="mb-2 flex items-center gap-2 font-bold">
            <RarityBadge rarity={rarity} />
            {RARITY_LABELS[rarity]}
            <span className="text-sm font-normal text-ink-soft">{items.length}種</span>
          </h3>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label={`${RARITY_LABELS[rarity]}のアイテム`}>
            {items.map((item) => (
              <LineupItem key={item.itemId} item={item} owned={owned} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
