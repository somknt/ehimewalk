// ガチャの愛媛のアイテム（2026-12-10 追加）。サーバーは supabase/migrations/022_ehime_gacha_items.sql（itemId・名前・種類・レア度を同じにする）。
// 実在のブランド名・商標（紅まどんな・今治タオル・一六タルトなど）は使わない。見ただけで何か分かる形にする。
// 絵は 16 × 22（衣装）と 8 × 8（ペット・食べ物）のドット絵。'.' は透明、O は輪郭
import type { PixelLayer } from '../components/PixelArt'
import {
  BOTTOM_OFFSET_Y,
  OUTLINE,
  SHOES_OFFSET_Y,
  TOP_OFFSET_Y,
  outfitLayer,
} from '../features/character/sprites'
import type { ItemMaster } from './items'

const MIKAN = '#f39800'
const MIKAN_LIGHT = '#ffd27a'
const LEAF = '#4caf50'
const STEM = '#6b4220'
const GOLD = '#f2c14e'
const GOLD_DARK = '#c99a2e'
const INDIGO = '#2b4a7a'
const INDIGO_DARK = '#1d3357'
const KASURI_WHITE = '#e8eef7'
const STRAW = '#e2c27a'

/** 8 × 8 の絵（ペット・食べ物） */
const sprite = (rows: string[], palette: Record<string, string>): PixelLayer => ({ rows, palette: { O: OUTLINE, ...palette } })

const gacha = (item: Omit<ItemMaster, 'acquisitionType'>): ItemMaster => ({ ...item, acquisitionType: 'gacha' })

export const EHIME_GACHA_ITEMS: ItemMaster[] = [
  // ---- 上の服 ----
  gacha({
    itemId: 'top_iyo_kasuri_happi',
    name: '伊予絣のはっぴ',
    category: 'top',
    rarity: 'N',
    description: '藍色に白いかすり模様。松山の伝統の織物をはっぴにしました。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOTWSSWTOO...', '..OTOTWTTWTOTO..', '..OTOWTTTTWOTO..', '..OtOTWTTWTOtO..', '....OttttttO....'],
        TOP_OFFSET_Y,
        { T: INDIGO, t: INDIGO_DARK, W: KASURI_WHITE },
      ),
    },
  }),
  gacha({
    itemId: 'top_uwakai_fisher',
    name: '宇和海の漁師シャツ',
    category: 'top',
    rarity: 'N',
    description: '青と白のしましま。宇和海の漁港で働く人みたいなシャツ。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOTTSSTTOO...', '..OWOWWWWWWOWO..', '..OTOTTTTTTOTO..', '..OWOWWWWWWOWO..', '....OttttttO....'],
        TOP_OFFSET_Y,
        { T: '#2a6fb0', t: '#1d4f80', W: '#f5f0e6' },
      ),
    },
  }),
  gacha({
    itemId: 'top_shimanami_jersey',
    name: 'しまなみサイクルジャージ',
    category: 'top',
    rarity: 'R',
    description: 'しまなみ海道を自転車で走るときのジャージ。海の青にみかん色の線。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOTTSSTTOO...', '..OTOTTTTTTOTO..', '..OAOAAAAAAOAO..', '..OTOTTWWTTOTO..', '....OttttttO....'],
        TOP_OFFSET_Y,
        { T: '#2aa5bd', t: '#1f7b8d', A: MIKAN, W: '#f5f0e6' },
      ),
    },
  }),
  gacha({
    itemId: 'top_henro_byakue',
    name: 'お遍路の白衣',
    category: 'top',
    rarity: 'R',
    description: '四国八十八か所をめぐるお遍路さんの白い衣。首には輪袈裟。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OOWPSSPWOO...', '..OWOWPWWPWOWO..', '..OWOWWPPWWOWO..', '..OwOWWWWWWOwO..', '....OwwwwwwO....'],
        TOP_OFFSET_Y,
        { W: '#fbf8f2', w: '#d9d2c5', P: '#7b3f8c' },
      ),
    },
  }),
  gacha({
    itemId: 'top_iyo_kacchu',
    name: '伊予の甲冑',
    category: 'top',
    rarity: 'SR',
    description: '赤い糸でつづった、伊予の武士のよろい。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['..OOKKKSSKKKOO..', '..OKOKKKKKKOKO..', '..OROKRKKRKORO..', '..OKOKKKKKKOKO..', '....ORGRRGRO....'],
        TOP_OFFSET_Y,
        { K: '#3a3f58', R: '#c0392b', G: GOLD },
      ),
    },
  }),
  gacha({
    itemId: 'top_ushioni',
    name: '牛鬼の衣装',
    category: 'top',
    rarity: 'SSR',
    description: '宇和島の祭りを練り歩く牛鬼の衣装。赤い体に、もさもさの毛。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['...OORRSSRROO...', '..OROrRRRRrORO..', '..OROKRRRRKORO..', '..OrOrRRRRrOrO..', '....OKrKKrKO....'],
        TOP_OFFSET_Y,
        { R: '#b3202a', r: '#7a141b', K: '#2a1a14' },
      ),
      // 体の後ろに、牛鬼の胴（しゅろの毛）を広げる
      back: outfitLayer(
        [
          '..OOOOOOOOOOOO..',
          '.ORRRRRRRRRRRRO.',
          '.ORrRRrRRrRRrRO.',
          '.ORRRRRRRRRRRRO.',
          '.OrRRrRRrRRrRRO.',
          '.ORRRRRRRRRRRRO.',
          '.OKOKOKOKOKOKOO.',
          '..K.K.K.K.K.K...',
        ],
        TOP_OFFSET_Y,
        { R: '#b3202a', r: '#7a141b', K: '#2a1a14' },
      ),
    },
  }),

  // ---- 下の服 ----
  gacha({
    itemId: 'bottom_iyo_kasuri_monpe',
    name: '伊予絣のもんぺ',
    category: 'bottom',
    rarity: 'N',
    description: '畑仕事にも散歩にも。かすり模様のもんぺ。',
    visual: { kind: 'outfit', front: outfitLayer(['....OBWBBWBO....', '....OWBOOBWO....'], BOTTOM_OFFSET_Y, { B: INDIGO, W: KASURI_WHITE }) },
  }),
  gacha({
    itemId: 'bottom_cycle_pants',
    name: 'サイクルパンツ',
    category: 'bottom',
    rarity: 'R',
    description: '長い橋もすいすい。横に海色の線が入ったパンツ。',
    visual: { kind: 'outfit', front: outfitLayer(['....OSKKKKSO....', '....OSKOOKSO....'], BOTTOM_OFFSET_Y, { K: '#2f2a33', S: '#2aa5bd' }) },
  }),

  // ---- 靴 ----
  gacha({
    itemId: 'shoes_henro_waraji',
    name: 'お遍路のわらじ',
    category: 'shoes',
    rarity: 'N',
    description: 'わらで編んだはきもの。遍路道を一歩ずつ。',
    visual: { kind: 'outfit', front: outfitLayer(['....ORYOOYRO....', '...OYYYOOYYYO...'], SHOES_OFFSET_Y, { Y: STRAW, R: '#8a5a2a' }) },
  }),
  gacha({
    itemId: 'shoes_ishizuchi_boots',
    name: '石鎚山の登山靴',
    category: 'shoes',
    rarity: 'R',
    description: '西日本でいちばん高い山にも登れる、じょうぶな靴。赤いひもつき。',
    visual: { kind: 'outfit', front: outfitLayer(['....OKROORKO....', '...OKKKOOKKKO...'], SHOES_OFFSET_Y, { K: '#6b4a2f', R: '#c0504d' }) },
  }),

  // ---- 頭 ----
  gacha({
    itemId: 'head_henro_sugegasa',
    name: 'お遍路の菅笠',
    category: 'head',
    rarity: 'N',
    description: '日差しも雨もよける、とんがりの笠。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['.......OO.......', '.....OOYYOO.....', '...OOYYKYYYOO...', '.OOYYYYKYYYYYOO.', 'OYYYYYYYYYYYYYYO', '.OOOOOOOOOOOOOO.'],
        1,
        { Y: STRAW, K: OUTLINE },
      ),
    },
  }),
  gacha({
    itemId: 'head_cycle_helmet',
    name: 'サイクルヘルメット',
    category: 'head',
    rarity: 'R',
    description: '風が通る穴つき。しまなみ海道のサイクリングに。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(
        ['.....OOOOOO.....', '...OOAAWAAAOO...', '..OAAAWAAAWAAO..', '..OAAAAAAAAAAO..', '..OKKKKKKKKKKO..'],
        1,
        { A: '#2aa5bd', W: '#f5f0e6', K: '#2f2a33' },
      ),
    },
  }),

  // ---- アクセサリー（胸もと） ----
  gacha({
    itemId: 'accessory_tobe_pendant',
    name: '砥部焼のペンダント',
    category: 'accessory',
    rarity: 'R',
    description: '白い焼きものに藍色の線。砥部の器みたいなペンダント。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(['......C..C......', '......OWWO......', '......OBWO......', '.......OO.......'], 13, { W: '#fbf8f2', B: '#2a5aa0', C: '#6b4220' }),
    },
  }),
  gacha({
    itemId: 'accessory_mizuhiki_brooch',
    name: '伊予水引のブローチ',
    category: 'accessory',
    rarity: 'SR',
    description: '紅白と金の糸を結んだ、伊予水引のかざり。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(['......RWWR......', '.....RGRRGR.....', '......RWWR......', '......G..G......'], 13, { R: '#d0283a', W: '#fbf8f2', G: GOLD }),
    },
  }),
  gacha({
    itemId: 'accessory_uwakai_pearl',
    name: '宇和海真珠のネックレス',
    category: 'accessory',
    rarity: 'SSR',
    description: '宇和海で育った真珠をつないだネックレス。やさしく光る。',
    visual: {
      kind: 'outfit',
      front: outfitLayer(['....Pp....pP....', '.....Pp..pP.....', '......PpGP......', '.......GG.......'], 13, { P: '#fff3f6', p: '#9a7fb0', G: GOLD }),
    },
  }),

  // ---- 背景 ----
  gacha({
    itemId: 'bg_uchiko_street',
    name: '内子の町並み',
    category: 'background',
    rarity: 'N',
    description: '白い壁と格子の窓が続く、昔ながらの町並み。',
    visual: {
      kind: 'background',
      css: [
        // 格子の窓（壁の高さだけ）
        'repeating-linear-gradient(90deg, transparent 0 14px, rgba(107,66,32,0.55) 14px 16px) 0 52% / 100% 16% no-repeat',
        'linear-gradient(180deg, #cfe9f5 0%, #cfe9f5 36%, #3f4250 36%, #3f4250 44%, #f6efe0 44%, #f6efe0 78%, #c9a36a 78%, #a98552 100%)',
      ].join(', '),
    },
  }),
  gacha({
    itemId: 'bg_kurushima_bridge',
    name: '来島海峡大橋',
    category: 'background',
    rarity: 'R',
    description: '島から島へ、白い大きな橋がつながる。',
    visual: {
      kind: 'background',
      css: [
        // 橋の塔と橋げた
        // 小さな絵でも 3 本見えるよう、塔の間隔は幅の割合で決める
        'repeating-linear-gradient(90deg, transparent 0 20%, #ffffff 20% 24%, transparent 24% 33%) 0 18% / 100% 40% no-repeat',
        // 塔から橋げたへ下がるケーブル
        'repeating-linear-gradient(60deg, transparent 0 9px, rgba(255,255,255,0.7) 9px 10px) 0 30% / 100% 24% no-repeat',
        'linear-gradient(180deg, transparent 0 52%, #ffffff 52% 58%, #9aa7b0 58% 60%, transparent 60%)',
        'linear-gradient(180deg, #a9dcf2 0%, #dff4fb 54%, #4cc3d9 58%, #2a8fa3 100%)',
      ].join(', '),
    },
  }),
  gacha({
    itemId: 'bg_ishizuchi_unkai',
    name: '石鎚山の雲海',
    category: 'background',
    rarity: 'SR',
    description: '朝の石鎚山。山のふもとに雲の海が広がる。',
    visual: {
      kind: 'background',
      css: [
        'radial-gradient(ellipse at 20% 78%, #ffffff 0 18%, transparent 19%)',
        'radial-gradient(ellipse at 70% 82%, #ffffff 0 22%, transparent 23%)',
        'linear-gradient(180deg, transparent 0 72%, #f4f6fa 72%)',
        // とがった山（下向きの三角）
        'conic-gradient(from 150deg at 50% 22%, #4a5a6e 0 60deg, transparent 60deg)',
        'linear-gradient(180deg, #ffcf8a 0%, #ffe9c4 40%, #cfe2f0 100%)',
      ].join(', '),
    },
  }),

  // ---- ペット ----
  gacha({
    itemId: 'pet_aoshima_cat',
    name: '青島のねこ',
    category: 'pet',
    rarity: 'R',
    description: 'ねこがたくさん暮らす、大洲の青島から来たみけねこ。',
    visual: {
      kind: 'pet',
      sprite: sprite(['.O....O.', 'OAO..OWO', 'OAAWWWWO', 'OWEWWEWO', 'OWWPPWWO', '.OWWWAO.', '.OWOOWO.', '..O..O..'], {
        W: '#f5efe6',
        A: MIKAN,
        E: OUTLINE,
        P: '#f6a5a5',
      }),
    },
  }),
  gacha({
    itemId: 'pet_uwajima_madai',
    name: '宇和島の真鯛',
    category: 'pet',
    rarity: 'SR',
    description: '宇和島の海で育った、ぴちぴちの真鯛。',
    visual: {
      kind: 'pet',
      sprite: sprite(['..OOO...', '.ORBRO.O', 'OERRRROO', 'ORRRRRRO', 'OrrrrrOO', '.OrrrO.O', '..OOO...', '........'], {
        R: '#d6404a',
        r: '#f6a5a5',
        B: '#5ab4e6',
        E: OUTLINE,
      }),
    },
  }),

  // ---- 食べ物（右手に持つ） ----
  gacha({
    itemId: 'food_mikan',
    name: 'みかん',
    category: 'food',
    rarity: 'N',
    description: '愛媛といえばこれ。葉っぱつきのみかん。',
    visual: {
      kind: 'food',
      sprite: sprite(['....GL..', '..OOOO..', '.OAAAAO.', 'OAaAAAAO', 'OAAAAAAO', 'OAAAAAAO', '.OAAAAO.', '..OOOO..'], {
        A: MIKAN,
        a: MIKAN_LIGHT,
        L: LEAF,
        G: STEM,
      }),
    },
  }),
  gacha({
    itemId: 'food_jakoten',
    name: 'じゃこ天',
    category: 'food',
    rarity: 'N',
    description: '小魚を骨ごとすりつぶして揚げた、宇和島の味。',
    visual: {
      kind: 'food',
      sprite: sprite(['........', '........', '.OOOOOO.', 'OJjJJjJO', 'OJJjJJjO', 'OjJJjJJO', '.OOOOOO.', '........'], {
        J: '#b8946a',
        j: '#7d5e3f',
      }),
    },
  }),
  gacha({
    itemId: 'food_imabari_yakitori',
    name: '今治焼き鳥',
    category: 'food',
    rarity: 'N',
    description: '鉄板でこんがり焼いた、今治の焼き鳥。',
    visual: {
      kind: 'food',
      sprite: sprite(['...S....', '..OOO...', '.OCcCO..', '..OCCcO.', '.OCcCO..', '..OCcCO.', '...OO...', '...S....'], {
        C: '#a8642c',
        c: '#d89a50',
        S: STRAW,
      }),
    },
  }),
  gacha({
    itemId: 'food_bocchan_dango',
    name: '坊っちゃん団子',
    category: 'food',
    rarity: 'R',
    description: '緑・黄・あずき色の3色だんご。道後のおみやげの定番。',
    visual: {
      kind: 'food',
      sprite: sprite(['..OOOO..', '.OGGGGO.', '..OOOO..', '.OYYYYO.', '..OOOO..', '.ObbbbO.', '..OOOO..', '...SS...'], {
        G: '#8fbf5a',
        Y: '#f2d27a',
        b: '#8a4a3a',
        S: STRAW,
      }),
    },
  }),
  gacha({
    itemId: 'food_iyo_tart',
    name: '伊予のタルト',
    category: 'food',
    rarity: 'R',
    description: 'ふわふわの生地で、ゆず風味のあんこを巻いた松山のお菓子。',
    visual: {
      kind: 'food',
      sprite: sprite(['..OOOO..', '.OYYYYO.', 'OYAAAAYO', 'OYAYYAYO', 'OYAYAAYO', 'OYAYYYYO', '.OAAAAO.', '..OOOO..'], {
        Y: '#f2d27a',
        A: '#6b3a2e',
      }),
    },
  }),
  gacha({
    itemId: 'food_mikan_juice',
    name: 'みかんジュース',
    category: 'food',
    rarity: 'R',
    description: '蛇口からみかんジュースが出る…なんてうわさも。しぼりたての1杯。',
    visual: {
      kind: 'food',
      sprite: sprite(['......S.', '.....S..', '.OOOOSO.', '.OAAAAO.', '.OAaAAO.', '.OAAAAO.', '.OAAAAO.', '.OOOOOO.'], {
        A: MIKAN,
        a: MIKAN_LIGHT,
        S: '#e85a5a',
      }),
    },
  }),
  gacha({
    itemId: 'food_uwajima_taimeshi',
    name: '宇和島鯛めし',
    category: 'food',
    rarity: 'SR',
    description: '鯛のお刺身を、卵入りのたれと一緒にごはんにのせて食べる。',
    visual: {
      kind: 'food',
      sprite: sprite(['........', '..RRRR..', '.WRWRWW.', 'OOOOOOOO', 'OBwBBwBO', '.OBBBBO.', '..OBBO..', '..OOOO..'], {
        R: '#f08080',
        W: '#fbf6ec',
        B: '#2a4a7a',
        w: '#e8eef7',
      }),
    },
  }),
  gacha({
    itemId: 'food_golden_mikan',
    name: '黄金みかん',
    category: 'food',
    rarity: 'SSR',
    description: 'きらきら光る、伝説の黄金のみかん。',
    visual: {
      kind: 'food',
      sprite: sprite(['W...GL..', '..OOOO.W', '.OYYYYO.', 'OYwYYYYO', 'OYYYYYYO', 'OYYYYYgO', '.OYYgYO.', 'W.OOOO..'], {
        Y: GOLD,
        g: GOLD_DARK,
        w: '#fff6c8',
        W: '#fff2a8',
        L: LEAF,
        G: STEM,
      }),
    },
  }),
]
