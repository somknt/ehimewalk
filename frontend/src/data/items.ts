// アイテムのマスタデータ。フェーズ2 で DynamoDB（ewq-master）へ移す。
// 実在のキャラクター・商標（例：みきゃん）は、利用許諾を確認するまで使わない。
import type { PixelLayer } from '../components/PixelArt'
import { validateDuplicateCoins, validatePool, type GachaRates } from '../domain/gacha'
import type { EquipSlot, ItemAcquisitionType, Rarity } from '../domain/types'
import {
  BOTTOM_OFFSET_Y,
  BOTTOM_PANTS_ROWS,
  BOTTOM_SKIRT_ROWS,
  OUTLINE,
  SHOES_OFFSET_Y,
  SHOES_ROWS,
  TOP_OFFSET_Y,
  TOP_SHIRT_ROWS,
  outfitLayer,
} from '../features/character/sprites'
import { EHIME_GACHA_ITEMS } from './ehimeGachaItems'
import { SPOT_ITEM_SEEDS, type SpotItemSeed } from './generated/spotItems'

export type ItemVisual =
  /** 体に重ねる衣装。back は体の後ろに描く（マントなど） */
  | { kind: 'outfit'; front: PixelLayer; back?: PixelLayer }
  /** 背景（CSS の background 値） */
  | { kind: 'background'; css: string }
  /** キャラクターの横に描くペット（8 × 8） */
  | { kind: 'pet'; sprite: PixelLayer }
  /** 右手に持つ食べ物（8 × 8。体より小さく縮めて手の位置に描く） */
  | { kind: 'food'; sprite: PixelLayer }

export interface ItemMaster {
  itemId: string
  name: string
  category: EquipSlot
  rarity: Rarity
  acquisitionType: ItemAcquisitionType
  description: string
  visual: ItemVisual
  /** placeholder：仮の絵（あとで差し替える）。画面に「仮の絵」と出す */
  artStatus?: 'final' | 'placeholder'
  /** 限定アイテムが手に入るスポット */
  spotId?: string
}

const MIKAN = '#f39800'
const MIKAN_LIGHT = '#ffd27a'
const LEAF = '#4caf50'
const STEM = '#6b4220'
const GOLD = '#f2c14e'
const GOLD_DARK = '#c99a2e'

const items: ItemMaster[] = [
  // ---- 初期装備 ----
  {
    itemId: 'top_adventure_tee',
    name: 'ぼうけんTシャツ',
    category: 'top',
    rarity: 'N',
    acquisitionType: 'starter',
    description: '瀬戸内の海の色をしたTシャツ。冒険はここから。',
    visual: { kind: 'outfit', front: outfitLayer(TOP_SHIRT_ROWS, TOP_OFFSET_Y, { T: '#4cc3d9', t: '#2a8fa3' }) },
  },
  {
    itemId: 'top_leaf_tee',
    name: 'もりのTシャツ',
    category: 'top',
    rarity: 'N',
    acquisitionType: 'starter',
    description: '石鎚の森みたいな、やさしい緑のTシャツ。',
    visual: { kind: 'outfit', front: outfitLayer(TOP_SHIRT_ROWS, TOP_OFFSET_Y, { T: '#6cbf6f', t: '#3b8f3f' }) },
  },
  {
    itemId: 'top_sunrise_tee',
    name: 'あさやけTシャツ',
    category: 'top',
    rarity: 'N',
    acquisitionType: 'starter',
    description: '朝の散歩が気持ちよくなる、さくら色のTシャツ。',
    visual: { kind: 'outfit', front: outfitLayer(TOP_SHIRT_ROWS, TOP_OFFSET_Y, { T: '#f6b3c6', t: '#d77a9b' }) },
  },
  {
    itemId: 'bottom_denim',
    name: 'デニムパンツ',
    category: 'bottom',
    rarity: 'N',
    acquisitionType: 'starter',
    description: '歩きやすいデニム。',
    visual: { kind: 'outfit', front: outfitLayer(BOTTOM_PANTS_ROWS, BOTTOM_OFFSET_Y, { B: '#3a5a8c' }) },
  },
  {
    itemId: 'bottom_navy_skirt',
    name: 'ネイビースカート',
    category: 'bottom',
    rarity: 'N',
    acquisitionType: 'starter',
    description: '動きやすい、紺色のスカート。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(BOTTOM_SKIRT_ROWS, BOTTOM_OFFSET_Y, { B: '#2f4a7a', b: '#22375c' }),
    },
  },
  {
    itemId: 'shoes_travel_boots',
    name: '旅のブーツ',
    category: 'shoes',
    rarity: 'N',
    acquisitionType: 'starter',
    description: 'どこまでも歩ける丈夫なブーツ。',
    visual: { kind: 'outfit', front: outfitLayer(SHOES_ROWS, SHOES_OFFSET_Y, { K: '#7a4a2a' }) },
  },
  {
    itemId: 'bg_seto_sea',
    name: '瀬戸内の海',
    category: 'background',
    rarity: 'N',
    acquisitionType: 'starter',
    description: 'おだやかな瀬戸内海と青い空。',
    visual: {
      kind: 'background',
      css: 'linear-gradient(180deg, #bfeefa 0%, #e8fbff 58%, #6fd3e6 58%, #4cc3d9 72%, #2aa5bd 100%)',
    },
  },

  // ---- ガチャ ----
  {
    itemId: 'top_traveler',
    name: '旅人の服',
    category: 'top',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: '遍路道も似合いそうな、落ち着いた色の服。',
    visual: { kind: 'outfit', front: outfitLayer(TOP_SHIRT_ROWS, TOP_OFFSET_Y, { T: '#9b6a3c', t: '#6b4220' }) },
  },
  {
    itemId: 'top_mikan_tee',
    name: 'みかん色のTシャツ',
    category: 'top',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: '愛媛のみかんみたいに元気な色。',
    visual: { kind: 'outfit', front: outfitLayer(TOP_SHIRT_ROWS, TOP_OFFSET_Y, { T: MIKAN, t: '#c46f00' }) },
  },
  {
    itemId: 'bottom_seto_skirt',
    name: '瀬戸内スカート',
    category: 'bottom',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: '波のように軽やかなスカート。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(BOTTOM_SKIRT_ROWS, BOTTOM_OFFSET_Y, { B: '#4cc3d9', b: '#2a8fa3' }),
    },
  },
  {
    itemId: 'bottom_khaki_pants',
    name: 'カーキのパンツ',
    category: 'bottom',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: 'どんな服にも合わせやすいパンツ。',
    visual: { kind: 'outfit', front: outfitLayer(BOTTOM_PANTS_ROWS, BOTTOM_OFFSET_Y, { B: '#9a8a5a' }) },
  },
  {
    itemId: 'shoes_white_sneakers',
    name: 'しろいスニーカー',
    category: 'shoes',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: 'まっしろで軽いスニーカー。',
    visual: { kind: 'outfit', front: outfitLayer(SHOES_ROWS, SHOES_OFFSET_Y, { K: '#f5f0e6' }) },
  },
  {
    itemId: 'head_straw_hat',
    name: '麦わら帽子',
    category: 'head',
    rarity: 'N',
    acquisitionType: 'gacha',
    description: '夏の島めぐりにぴったり。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        [
          '.....OOOOOO.....',
          '....OYYYYYYO....',
          '....OYYYYYYO....',
          '...ORRRRRRRRO...',
          'OYYYYYYYYYYYYYYO',
          '.OOOOOOOOOOOOOO.',
        ],
        1,
        { Y: '#e9c46a', R: '#c0504d' },
      ),
    },
  },
  {
    itemId: 'shoes_mikan_sneakers',
    name: 'みかんスニーカー',
    category: 'shoes',
    rarity: 'R',
    acquisitionType: 'gacha',
    description: '足取りが軽くなる（気がする）スニーカー。',
    visual: { kind: 'outfit', front: outfitLayer(SHOES_ROWS, SHOES_OFFSET_Y, { K: MIKAN }) },
  },
  {
    itemId: 'head_mikan_hat',
    name: 'みかん帽子',
    category: 'head',
    rarity: 'R',
    acquisitionType: 'gacha',
    description: 'まるいみかんの帽子。葉っぱつき。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        [
          '.......GL.......',
          '.....OOOOOO.....',
          '...OOAAAAAAOO...',
          '..OAAAaAAAAAAO..',
          '..OAAAAAAAAAAO..',
          '..OOOOOOOOOOOO..',
        ],
        0,
        { A: MIKAN, a: MIKAN_LIGHT, L: LEAF, G: STEM },
      ),
    },
  },
  {
    itemId: 'accessory_mikan_pendant',
    name: 'みかん型ペンダント',
    category: 'accessory',
    rarity: 'R',
    acquisitionType: 'gacha',
    description: '胸元で光る小さなみかん。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(['.......L........', '.......AA.......', '.......AA.......'], 14, { A: MIKAN, L: LEAF }),
    },
  },
  {
    itemId: 'bg_mikan_field',
    name: 'みかん畑',
    category: 'background',
    rarity: 'R',
    acquisitionType: 'gacha',
    description: '段々畑にみかんが実る、愛媛の秋の景色。',
    visual: {
      kind: 'background',
      css: [
        'radial-gradient(circle at 18% 72%, #f39800 0 5px, transparent 6px)',
        'radial-gradient(circle at 42% 82%, #f39800 0 5px, transparent 6px)',
        'radial-gradient(circle at 70% 70%, #f39800 0 5px, transparent 6px)',
        'radial-gradient(circle at 86% 86%, #f39800 0 5px, transparent 6px)',
        'linear-gradient(180deg, #fff3d6 0%, #fff3d6 55%, #86c988 55%, #4caf50 100%)',
      ].join(', '),
    },
  },
  {
    itemId: 'bg_seto_sunset',
    name: '瀬戸内の夕焼け',
    category: 'background',
    rarity: 'R',
    acquisitionType: 'gacha',
    description: '島々の向こうに沈む夕日。',
    visual: {
      kind: 'background',
      css: 'linear-gradient(180deg, #ffd27a 0%, #f9a61f 35%, #e8730c 58%, #6b4a7a 58%, #3b3f6b 100%)',
    },
  },
  {
    itemId: 'top_starry_cape',
    name: '星空のマント',
    category: 'top',
    rarity: 'SR',
    acquisitionType: 'gacha',
    description: '石鎚山から見上げた夜空のようなマント。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOTTSSTTOO...', '..OTOTYTTTTOTO..', '..OTOTTTTYTOTO..', '..OtOTYTTTTOtO..', '....OttttttO....'],
        TOP_OFFSET_Y,
        { T: '#2b3a67', t: '#1d274a', Y: '#ffe27a' },
      ),
      back: outfitLayer(
        [
          '..OOOOOOOOOOOO..',
          '.OTTTTTTTTTTTTO.',
          '.OTYTTTTTTTTTTO.',
          '.OTTTTTTTTTTYTO.',
          '.OTTTTTTTTTTTTO.',
          '.OTTYTTTTTTTTTO.',
          '.OTTTTTTTTTTTTO.',
          '..OOOOOOOOOOOO..',
        ],
        TOP_OFFSET_Y,
        { T: '#2b3a67', Y: '#ffe27a' },
      ),
    },
  },
  {
    itemId: 'pet_koromikan',
    name: 'ころみかん',
    category: 'pet',
    rarity: 'SR',
    acquisitionType: 'gacha',
    description: 'ころころ転がってついてくる、みかんの妖精。',
    visual: {
      kind: 'pet',
      sprite: {
        rows: ['...GL...', '..OOOO..', '.OAAAAO.', 'OAaAAAAO', 'OAEAAEAO', 'OAAAAAAO', '.OAAAAO.', '..OOOO..'],
        palette: { O: OUTLINE, A: MIKAN, a: MIKAN_LIGHT, E: OUTLINE, L: LEAF, G: STEM },
      },
    },
  },
  {
    itemId: 'top_golden_haori',
    name: '黄金みかんの羽織',
    category: 'top',
    rarity: 'SSR',
    acquisitionType: 'gacha',
    description: 'きらきら輝く、伝説のみかん色の羽織。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOGGSSGGOO...', '..OGOGAGGAGOGO..', '..OGOGGAAGGOGO..', '..OgOGGGGGGOgO..', '....OggggggO....'],
        TOP_OFFSET_Y,
        { G: GOLD, g: GOLD_DARK, A: MIKAN },
      ),
      back: outfitLayer(
        [
          '..OOOOOOOOOOOO..',
          '.OGGGGGGGGGGGGO.',
          '.OGGGGGGGGGGGGO.',
          '.OaaaaaaaaaaaaO.',
          '.OaaaaaaaaaaaaO.',
          '.OggggggggggggO.',
          '.OggggggggggggO.',
          '..OOOOOOOOOOOO..',
        ],
        TOP_OFFSET_Y,
        { G: GOLD, a: MIKAN_LIGHT, g: GOLD_DARK },
      ),
    },
  },
  {
    itemId: 'head_golden_crown',
    name: '黄金みかんの冠',
    category: 'head',
    rarity: 'SSR',
    acquisitionType: 'gacha',
    description: 'みかんの王様だけがかぶれる冠。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['.......LL.......', '...Y...AA...Y...', '...YO.OAAO.OY...', '...OYOYAAYOYO...', '...OYYYYYYYYO...', '...OOOOOOOOOO...'],
        0,
        { Y: GOLD, A: MIKAN, L: LEAF },
      ),
    },
  },

  // ---- ガチャ：愛媛のアイテム（2026-12-10 追加。食べ物はここから） ----
  ...EHIME_GACHA_ITEMS,

  // ---- 地域限定（スポットのチェックインで獲得） ----
  {
    itemId: 'head_castle_kabuto',
    name: '城主の兜',
    category: 'head',
    rarity: 'SR',
    acquisitionType: 'spot',
    description: '松山城を訪れた人だけがかぶれる兜。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        [
          '...Y........Y...',
          '....Y......Y....',
          '.....Y.YY.Y.....',
          '....OOOOOOOO....',
          '...OKKKKKKKKO...',
          '..OKKKKKKKKKKO..',
          '.OKKKOOOOOOKKKO.',
          '.OKKO......OKKO.',
        ],
        0,
        { K: '#3a3f58', Y: '#e9b949' },
      ),
    },
  },
  {
    itemId: 'top_onsen_yukata',
    name: '温泉浴衣',
    category: 'top',
    rarity: 'SR',
    acquisitionType: 'spot',
    description: '道後温泉本館を訪れた記念の浴衣。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOTtSStTOO...', '..OTOTTtTTTOTO..', '..OTOTTTtTTOTO..', '..OTOAAAAAAOTO..', '....OTTTTTTO....'],
        TOP_OFFSET_Y,
        { T: '#eef4fb', t: '#2a6fb0', A: '#b8324a' },
      ),
    },
  },
  {
    itemId: 'head_pirate_hat',
    name: '海賊風の帽子',
    category: 'head',
    rarity: 'SR',
    acquisitionType: 'spot',
    description: '海城・今治城を訪れた記念の帽子。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        [
          '......OOOO......',
          '....OOKKKKOO....',
          '...OKKKKKKKKO...',
          '.OOKKKKWWKKKKOO.',
          'OKKKKKKKKKKKKKKO',
          '.OOOOOOOOOOOOOO.',
        ],
        1,
        { K: '#2f2a33', W: '#f5f0e6' },
      ),
    },
  },
  {
    itemId: 'accessory_sunset_mantle',
    name: '夕焼けのマント',
    category: 'accessory',
    rarity: 'SR',
    acquisitionType: 'spot',
    description: '下灘駅で見た、伊予灘の夕焼けの色のマント。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(['....OMMOOMMO....'], 12, { M: '#f07a3a' }),
      back: outfitLayer(
        [
          '..OOOOOOOOOOOO..',
          '.OAAAAAAAAAAAAO.',
          '.OAAAAAAAAAAAAO.',
          '.OBBBBBBBBBBBBO.',
          '.OBBBBBBBBBBBBO.',
          '.OCCCCCCCCCCCCO.',
          '.OCCCCCCCCCCCCO.',
          '..OOOOOOOOOOOO..',
        ],
        TOP_OFFSET_Y,
        { A: '#ffb347', B: '#f07a3a', C: '#8e4b8f' },
      ),
    },
  },
  {
    itemId: 'top_samurai_armor',
    name: '武将衣装',
    category: 'top',
    rarity: 'SR',
    acquisitionType: 'spot',
    description: '宇和島城を訪れた記念の、武将の衣装。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['..OOKKKSSKKKOO..', '..OKOKGKKGKOKO..', '..OKOKKGGKKOKO..', '..OkOKGKKGKOkO..', '....ORRRRRRO....'],
        TOP_OFFSET_Y,
        { K: '#3a3f58', k: '#262a3d', G: '#e9b949', R: '#b8324a' },
      ),
    },
  },
]

// ---- 中・大スポットの限定アイテム（2026-12-02 追加。絵は仮） ----
// 形はスロットごとに共通で、色をアイテムごとに変える。大スポットは金の飾りを付けて、中スポットより豪華にする。
// 本番の絵ができたら、その itemId のアイテムを上の一覧に書き、ここで作られないようにする（ITEMS で上書きされる）

/** アイテムごとの色（itemId から決める。同じアイテムはいつも同じ色） */
const PLACEHOLDER_COLORS = [
  ['#c0504d', '#8e3532'],
  ['#2a6fb0', '#1d4f80'],
  ['#4caf50', '#2e7031'],
  ['#8e4b8f', '#653466'],
  ['#f39800', '#c46f00'],
  ['#2aa5bd', '#1f7b8d'],
  ['#d77a9b', '#a85273'],
  ['#7a4a2a', '#55321b'],
  ['#3a3f58', '#262a3d'],
  ['#e9c46a', '#c9a043'],
] as const
function placeholderColors(itemId: string) {
  let hash = 0
  for (const ch of itemId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return PLACEHOLDER_COLORS[hash % PLACEHOLDER_COLORS.length]
}

function placeholderVisual(seed: SpotItemSeed): ItemVisual {
  const [main, shade] = placeholderColors(seed.itemId)
  const large = seed.spotTier === 'large'
  // 大スポットは金、中スポットは白の飾り
  const trim = large ? GOLD : '#f5f0e6'
  const palette = { A: main, a: shade, G: trim }
  switch (seed.category) {
    case 'head':
      return {
        kind: 'outfit',
        front: outfitLayer(
          large
            ? ['...G..G..G..G...', '...GGOOOOOOGG...', '...OAAAAAAAAO...', '..OAAGAAAAGAAO..', '..OAAAAAAAAAAO..', '..OOOOOOOOOOOO..']
            : ['.....OOOOOO.....', '...OOAAAAAAOO...', '..OAAAGAAAAAAO..', '..OAAAAAAAAAAO..', '.OaaaaaaaaaaaaO.', '..OOOOOOOOOOOO..'],
          0,
          palette,
        ),
      }
    case 'shoes':
      return { kind: 'outfit', front: outfitLayer(['....OAAOOAAO....', '...OGAAOOAAGO...'], SHOES_OFFSET_Y, palette) }
    case 'pet':
      return {
        kind: 'pet',
        sprite: {
          rows: ['.O....O.', 'OAO..OAO', 'OAAAAAAO', 'OAEAAEAO', 'OAAGGAAO', '.OAAAAO.', '.OaOOaO.', '..O..O..'],
          palette: { O: OUTLINE, E: OUTLINE, ...palette },
        },
      }
    case 'accessory':
      if (seed.backLayer) {
        return {
          kind: 'outfit',
          front: outfitLayer(['....OGAOOAGO....'], 12, palette),
          back: outfitLayer(
            [
              '..OOOOOOOOOOOO..',
              '.OAAAAAAAAAAAAO.',
              '.OAAAAAAAAAAAAO.',
              '.OAAAAAAAAAAAAO.',
              '.OaaaaaaaaaaaaO.',
              '.OaaaaaaaaaaaaO.',
              large ? '.OGGGGGGGGGGGGO.' : '.OaaaaaaaaaaaaO.',
              '..OOOOOOOOOOOO..',
            ],
            TOP_OFFSET_Y,
            palette,
          ),
        }
      }
      return {
        kind: 'outfit',
        front: outfitLayer(large ? ['......G..G......', '.......GG.......', '......OAAO......', '......OAAO......'] : ['.......G........', '.......AA.......', '.......AA.......'], large ? 13 : 14, palette),
      }
    default:
      return {
        kind: 'outfit',
        front: outfitLayer(
          large
            ? ['...OOAGSSGAOO...', '..OAOAGAAGAOAO..', '..OAOAGAAGAOAO..', '..OaOAGGGGAOaO..', '....OaGaaGaO....']
            : ['...OOAASSAAOO...', '..OAOAAAAAAOAO..', '..OAOAGAAGAOAO..', '..OaOAAAAAAOaO..', '....OaaaaaaO....'],
          TOP_OFFSET_Y,
          palette,
        ),
      }
  }
}

const handMade = new Set(items.map((item) => item.itemId))
for (const seed of SPOT_ITEM_SEEDS) {
  if (handMade.has(seed.itemId)) continue
  items.push({
    itemId: seed.itemId,
    name: seed.name,
    category: seed.category,
    rarity: seed.rarity,
    acquisitionType: 'spot',
    description: seed.description,
    visual: placeholderVisual(seed),
    artStatus: 'placeholder',
    spotId: seed.spotId,
  })
}

export const ITEMS: ReadonlyMap<string, ItemMaster> = new Map(items.map((item) => [item.itemId, item]))

export function getItem(itemId: string | null | undefined): ItemMaster | undefined {
  return itemId ? ITEMS.get(itemId) : undefined
}

export const STARTER_EQUIPMENT: Partial<Record<EquipSlot, string>> = {
  top: 'top_adventure_tee',
  bottom: 'bottom_denim',
  shoes: 'shoes_travel_boots',
  background: 'bg_seto_sea',
}

/** キャラクター作成で選べる初期衣装 */
export const STARTER_TOP_IDS = ['top_adventure_tee', 'top_leaf_tee', 'top_sunrise_tee'] as const
export const STARTER_BOTTOM_IDS = ['bottom_denim', 'bottom_navy_skirt'] as const

export const RARITY_LABELS: Record<Rarity, string> = {
  N: 'ノーマル',
  R: 'レア',
  SR: 'スーパーレア',
  SSR: 'ウルトラレア',
}

/** 通常ガチャの排出確率（合計 1）。画面にもこの値を表示する */
export const NORMAL_GACHA_RATES: GachaRates = { N: 0.6, R: 0.3, SR: 0.09, SSR: 0.01 }

/**
 * 持っているアイテムが出たときに変換するコイン（レア度別）。
 * ウルトラレア（SSR）は 2026-12-10 に 50 → 100（ガチャ 1 回の 50 コインより多く戻る）。
 * サーバーは supabase/migrations/024_ur_duplicate_100.sql（gacha_rates.duplicate_coins）と同じにする
 */
export const GACHA_DUPLICATE_COINS: Record<Rarity, number> = { N: 5, R: 15, SR: 30, SSR: 100 }

/**
 * 持っているアイテムが出たときに、コインに足してもらえるみかんポイント（2026-12-10 決定。コインの変換はそのまま）。
 * サーバーは supabase/migrations/023_gacha_duplicate_mikan.sql（gacha_rates.duplicate_mikan_points）と同じにする
 */
export const GACHA_DUPLICATE_MIKAN: Record<Rarity, number> = { N: 2, R: 5, SR: 15, SSR: 50 }

/** 通常ガチャの対象アイテム（初期衣装と地域限定は出ない） */
export const NORMAL_GACHA_POOL: readonly ItemMaster[] = items.filter((item) => item.acquisitionType === 'gacha')

/** ガチャの候補として使える形（domain/gacha の drawItem に渡す） */
export const NORMAL_GACHA_CANDIDATES = NORMAL_GACHA_POOL.map((item) => ({ itemId: item.itemId, rarity: item.rarity }))

// 確率の合計や、確率のあるレアリティに候補があるか、変換コインが正しいかを読み込み時に確かめる
validatePool(NORMAL_GACHA_CANDIDATES, NORMAL_GACHA_RATES)
validateDuplicateCoins(GACHA_DUPLICATE_COINS)
