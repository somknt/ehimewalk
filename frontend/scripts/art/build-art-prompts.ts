// イラスト（GPT の画像生成）に送るプロンプトを、アプリのデータから作る。
//   npx jiti scripts/art/build-art-prompts.ts   （frontend で実行）
// 出力：
//   docs/art/illustration-prompts.md  … そのまま GPT に送れるプロンプト（1 枚ずつ）
//   docs/art/art-manifest.json        … 作る画像の一覧（ファイル名・重ね方）。あとで画面に組み込むときに使う
// アイテムを足したり名前を変えたりしたら、もう一度実行する（手で直さない）
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS, RARITY_LABELS, type ItemMaster } from '../../src/data/items'
import { getSpot } from '../../src/data/spots'
import type { EquipSlot, GenderId, Rarity } from '../../src/domain/types'
import { EYE_COLORS, GENDERS, HAIR_COLORS, HAIR_STYLES, OUTLINE, SKIN_TONES } from '../../src/features/character/sprites'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const outDir = join(root, 'docs', 'art')

// ---- 重ね方の決まり（画面に組み込むときも、この決まりで重ねる） ----
const CANVAS = '1024×1536'
const PET_CANVAS = '1024×1024'
/** 性別ごとに描き分けるスロット（服）。それ以外は男女共通の 1 枚 */
const GENDERED_SLOTS: readonly EquipSlot[] = ['top', 'bottom']
const GENDER_LIST = Object.keys(GENDERS) as GenderId[]
const GENDER_WORD: Record<GenderId, string> = { boy: '男の子', girl: '女の子' }

const SLOT_GUIDE: Partial<Record<EquipSlot, { word: string; draw: string }>> = {
  head: {
    word: '頭にかぶるもの',
    draw: '頭の上にかぶる部分だけを描く。どの髪型（ショート・ボブ・ロング）の上にかぶっても不自然にならない形にする（髪の上に重ねて表示する）。',
  },
  top: {
    word: '上半身の服',
    draw: '首もとから腰までの服（袖を含む）だけを描く。腕・手・首は描かず、服の袖口・えりもとで切る。',
  },
  bottom: {
    word: '下半身の服',
    draw: '腰から下の服（パンツ・スカートなど）だけを描く。脚・靴は描かない。',
  },
  shoes: { word: '靴', draw: '足首から下の靴だけを、左右とも描く。脚は描かない。' },
  accessory: {
    word: 'アクセサリー',
    draw: '首・胸もと・肩・腰など、体に付ける小物だけを描く。体・服は描かない。',
  },
}

const RARITY_STYLE: Record<Rarity, string> = {
  N: 'シンプルで日常的。飾りは少なめ',
  R: 'ワンポイントの飾りや模様が入る。白いふちどり',
  SR: '豪華。金色のふちどりや細かい模様',
  SSR: '伝説級。金色と光の粒をあしらった特別なデザイン（ただしキャラより目立ちすぎない）',
}

// ---- ドット絵（ピクセルアート）の決まり ----
// GPT の画像生成は、何も言わないとふつうのイラストになるため、すべてのプロンプトの最初と最後に必ず入れる。
// マス目の数を決めて、1 マスを 16px の正方形で塗る（拡大しても、にじまない四角い点になる）
const PIXEL = 16
const GRID = { w: 1024 / PIXEL, h: 1536 / PIXEL }
const PET_GRID = { w: 1024 / PIXEL, h: 1024 / PIXEL }

/** すべてのプロンプトの先頭 */
const PIXEL_HEADER = [
  '【必ずドット絵（ピクセルアート）で描いてください。ふつうのイラスト・アニメ塗り・水彩・3D・写真風は不可】',
  'Pixel art sprite only (16-bit SNES-era RPG style). Hard square pixels, no anti-aliasing, no gradients, no blur, no soft shading.',
]

/** ドット絵の描き方（キャンバスごと） */
const pixelRules = (grid: { w: number; h: number }) => [
  `ドット絵：横 ${grid.w} × 縦 ${grid.h} マスの方眼に描き、1 マスを ${PIXEL}×${PIXEL}px の正方形でベタ塗りして拡大する（ニアレストネイバー拡大）。点はすべて同じ大きさの正方形で、ずれたり斜めになったりしない。`,
  '色はベタ塗りだけ。グラデーション・ぼかし・アンチエイリアス（ふちのなめらかな中間色）・ノイズ・質感は入れない。影は 1 段だけ濃い色のマスで表す。',
  `ふちどりは 1 マス分の焦げ茶の線（${OUTLINE}）。使う色は全部で 16 色くらいまで。`,
  '画風：2.5頭身のちびキャラのドット絵（昔のRPGのキャラのような、かわいい見た目）。明るく、愛媛・みかんの雰囲気。',
  '文字・ロゴ・サイン・透かしは入れない。',
]
const COMMON_STYLE = pixelRules(GRID)

/** すべてのプロンプトの最後（念押し） */
const PIXEL_FOOTER = [
  `最後にもう一度：ドット絵（ピクセルアート）で、1 マス ${PIXEL}px の正方形の点だけで描くこと。なめらかな線やグラデーションのある絵は作り直してください。`,
]

/** 体に重ねる絵（体・顔・髪・服・装備）の共通ルール */
const LAYER_RULES = [
  `大きさは ${CANVAS}（縦長。${GRID.w} × ${GRID.h} マス）、背景は透明の PNG。`,
  '添付の「基準の体」とまったく同じ位置・大きさ・向き・ポーズに、マス目までぴったり重なるように描く（キャラを動かしたり、大きさを変えたりしない）。',
  '頼んだものだけを描き、それ以外（体・顔・髪・ほかの服・影・地面）は描かずに透明にする。',
  ...COMMON_STYLE,
]

// ---- 作る画像の一覧 ----
interface Asset {
  file: string
  group: string
  title: string
  /** 重ねる場所（画面に組み込むとき使う） */
  layer: 'base_reference' | 'body' | 'face' | 'hair_back' | 'hair_front' | 'item_back' | 'item_front' | 'pet' | 'background'
  slot?: EquipSlot
  itemId?: string
  gender?: GenderId
  attach: string[]
  prompt: string
}
const assets: Asset[] = []

const block = (lines: (string | false | undefined)[]) => lines.filter(Boolean).join('\n')
const bullets = (lines: string[]) => lines.map((l) => `- ${l}`).join('\n')

// 1. 基準の体（ほかのすべての絵の位置合わせに使う。最初に作る）
for (const gender of GENDER_LIST) {
  assets.push({
    file: `base/base_${gender}.png`,
    group: '1. 基準の体（最初に作る）',
    title: `基準の体（${GENDER_WORD[gender]}）`,
    layer: 'base_reference',
    gender,
    attach: gender === 'girl' ? ['base/base_boy.png'] : [],
    prompt: block([
      `EhimeWalk（愛媛を歩いて冒険するスマホゲーム）のキャラクターの「基準の体」を描いてください。${GENDER_WORD[gender]}です。`,
      gender === 'girl'
        ? '添付の男の子の基準の体と、立ち位置・頭の大きさ・ポーズ・体の大きさをまったく同じにしてください（服や髪を重ねるため、体の形はほぼ同じにする）。顔はまつげのある女の子らしい顔にします。'
        : undefined,
      '内容：',
      bullets([
        '正面を向いて、まっすぐ立つ。腕は体から少し離して下ろす（手のひらは体側）。足は少し開く。',
        `キャラは横の真ん中（左右 ${GRID.w / 2} マスずつ）。頭のてっぺんは上から 16 マス目（帽子をかぶる余白を空ける）、足の裏は下から 6 マス目。体の幅は 24 マスくらい。`,
        '肌の色は ' + SKIN_TONES.light.S + '。髪は茶色（' + HAIR_COLORS.brown.H + '）のショート。目は茶色（' + EYE_COLORS.brown.E + '）。',
        '服は、白いシンプルなインナー（タンクトップと短パン）だけ。はだし。',
        '表情はにっこり。',
      ]),
      '共通ルール：',
      bullets([`大きさは ${CANVAS}（縦長。${GRID.w} × ${GRID.h} マス）、背景は透明の PNG。`, ...COMMON_STYLE]),
      'この絵は、ほかのすべての絵（髪・服・装備）の位置合わせに使います。',
    ]),
  })
}

// 2. 体（肌の色ごと）・顔（目の色ごと）・髪（髪型 × 色ごと）
for (const gender of GENDER_LIST) {
  for (const [skinId, skin] of Object.entries(SKIN_TONES)) {
    assets.push({
      file: `base/body_${gender}_${skinId}.png`,
      group: '2. 体・顔・髪',
      title: `体（${GENDER_WORD[gender]}・肌「${skin.label}」）`,
      layer: 'body',
      gender,
      attach: [`base/base_${gender}.png`],
      prompt: block([
        `添付の基準の体（${GENDER_WORD[gender]}）から、髪と、顔のパーツ（目・まゆ・口・ほお）を消した「体だけ」の絵にしてください。`,
        `肌の色は ${skin.S}（${skin.label}）にする。白いインナー（タンクトップと短パン）は残す。耳は残す。`,
        '共通ルール：',
        bullets(LAYER_RULES),
      ]),
    })
  }
  for (const [eyeId, eye] of Object.entries(EYE_COLORS)) {
    assets.push({
      file: `base/face_${gender}_${eyeId}.png`,
      group: '2. 体・顔・髪',
      title: `顔（${GENDER_WORD[gender]}・目「${eye.label}」）`,
      layer: 'face',
      gender,
      attach: [`base/base_${gender}.png`],
      prompt: block([
        `添付の基準の体（${GENDER_WORD[gender]}）の、顔のパーツ（目・まゆ・口・ほおの赤み${gender === 'girl' ? '・まつげ' : ''}）だけを描いてください。`,
        `目の色は ${eye.E}（${eye.label}）。表情はにっこり。肌・輪郭・髪は描かない。`,
        '共通ルール：',
        bullets(LAYER_RULES),
      ]),
    })
  }
  for (const [styleId, style] of Object.entries(HAIR_STYLES)) {
    for (const [colorId, color] of Object.entries(HAIR_COLORS)) {
      const hasBack = styleId !== 'short'
      const styleHint =
        styleId === 'short'
          ? `${GENDER_WORD[gender]}らしいショートヘア（耳が少し見える）`
          : styleId === 'bob'
            ? `${GENDER_WORD[gender]}らしいボブ（あご下くらいの長さ）`
            : `${GENDER_WORD[gender]}らしいロング（肩より下、胸のあたりまで${gender === 'boy' ? '。後ろで1つに結んでもよい' : ''}）`
      const common = `髪型：${style.label}。${styleHint}。髪の色は ${color.H}（影は ${color.h}）。`
      assets.push({
        file: `base/hair_${gender}_${styleId}_${colorId}_front.png`,
        group: '2. 体・顔・髪',
        title: `髪・前（${GENDER_WORD[gender]}・${style.label}・${color.label}）`,
        layer: 'hair_front',
        gender,
        attach: [`base/base_${gender}.png`],
        prompt: block([
          `添付の基準の体（${GENDER_WORD[gender]}）にかぶせる「髪」だけを描いてください（顔と体より手前に重ねる部分）。`,
          common,
          hasBack ? '頭と体の後ろに回る髪（後ろ髪）は、別の絵にするので描かない。' : '',
          '共通ルール：',
          bullets(LAYER_RULES),
        ]),
      })
      if (hasBack) {
        assets.push({
          file: `base/hair_${gender}_${styleId}_${colorId}_back.png`,
          group: '2. 体・顔・髪',
          title: `髪・後ろ（${GENDER_WORD[gender]}・${style.label}・${color.label}）`,
          layer: 'hair_back',
          gender,
          attach: [`base/base_${gender}.png`, `base/hair_${gender}_${styleId}_${colorId}_front.png`],
          prompt: block([
            `添付の基準の体（${GENDER_WORD[gender]}）の後ろに見える「後ろ髪」だけを描いてください（体より奥に重ねる部分）。`,
            common,
            '添付の「髪・前」と自然につながる形にする。前髪・顔まわりの髪は描かない。',
            '共通ルール：',
            bullets(LAYER_RULES),
          ]),
        })
      }
    }
  }
}

// 3. 装備（アイテム）
const SOURCE_GROUP: Record<ItemMaster['acquisitionType'], string> = {
  starter: '3. 初期装備',
  gacha: '4. ガチャの装備・ペット・背景',
  spot: '5. 現地で手に入る限定装備',
  login_bonus: '6. その他',
}

/** 手作りの絵の色（ドット絵のパレット）。仮の絵（色は自動）のアイテムは出さない */
function itemColors(item: ItemMaster): string[] {
  if (item.artStatus === 'placeholder') return []
  const v = item.visual
  const palettes = v.kind === 'outfit' ? [v.front.palette, v.back?.palette ?? {}] : v.kind === 'pet' ? [v.sprite.palette] : []
  const colors = new Set<string>()
  for (const p of palettes) for (const [key, c] of Object.entries(p)) if (key !== 'O' && key !== 'E' && c !== OUTLINE) colors.add(c)
  return [...colors]
}

function itemMotif(item: ItemMaster): string {
  if (item.acquisitionType !== 'spot') return item.description
  const spot = item.spotId ? getSpot(item.spotId) : undefined
  const [, feature] = item.description.split('：')
  return [
    spot ? `愛媛県${spot.municipality}の「${spot.name}」を訪れた人だけが手に入る記念の装備。` : item.description,
    feature ? `モチーフ：${feature}。` : '',
    'そのスポットらしさが一目でわかるデザインにする（実在の建物・人物をそのまま描くのではなく、色・形・模様に取り入れる）。',
  ].join('')
}

function itemLines(item: ItemMaster): string[] {
  const colors = itemColors(item)
  return [
    `アイテム名：「${item.name}」（${item.itemId}）`,
    `説明：${itemMotif(item)}`,
    colors.length ? `色：${colors.join('、')}（いまのドット絵の色。これに合わせる）` : '色：モチーフに合う色を選ぶ（明るく、ほかの服と合わせやすい色）',
    `レア度：${item.rarity}（${RARITY_LABELS[item.rarity]}）…${RARITY_STYLE[item.rarity]}`,
  ]
}

const sortedItems = [...ITEMS.values()].sort((a, b) => {
  const order = ['starter', 'gacha', 'spot', 'login_bonus']
  return order.indexOf(a.acquisitionType) - order.indexOf(b.acquisitionType)
})

for (const item of sortedItems) {
  const group = SOURCE_GROUP[item.acquisitionType]
  if (item.visual.kind === 'background') {
    assets.push({
      file: `items/${item.itemId}.png`,
      group,
      title: `背景「${item.name}」`,
      layer: 'background',
      slot: 'background',
      itemId: item.itemId,
      attach: ['base/base_boy.png'],
      prompt: block([
        'EhimeWalk のキャラクターの後ろに置く「背景」を描いてください。',
        ...itemLines(item),
        '内容：',
        bullets([
          `大きさは ${CANVAS}（縦長。${GRID.w} × ${GRID.h} マス）。背景は透明にしない（画面いっぱいの風景のドット絵）。`,
          '人物・動物・文字は描かない。真ん中の下のほうにキャラが立つので、そこは地面や道など、立てる場所にする（添付の基準の体は大きさの目安。絵には描かない）。',
          '空・海・山などの広い面も、グラデーションにせず、2〜3 段の色の帯やドットの模様で表す（昔のRPGの背景のように）。',
          ...COMMON_STYLE,
        ]),
      ]),
    })
    continue
  }
  if (item.visual.kind === 'pet') {
    assets.push({
      file: `items/${item.itemId}.png`,
      group,
      title: `ペット「${item.name}」`,
      layer: 'pet',
      slot: 'pet',
      itemId: item.itemId,
      attach: ['base/base_boy.png'],
      prompt: block([
        'EhimeWalk のキャラクターの足もとについてくる「ペット」を 1 匹描いてください。',
        ...itemLines(item),
        '内容：',
        bullets([
          `大きさは ${PET_CANVAS}（正方形。${PET_GRID.w} × ${PET_GRID.h} マス）、背景は透明の PNG。ペットは真ん中に、全身が入る大きさで（横 40 マスくらい）。`,
          'ななめ前を向いて、ちょこんと立つか座る。キャラの横に小さく並べて表示する（大きさは添付の基準の体のひざくらい）。',
          ...pixelRules(PET_GRID),
        ]),
      ]),
    })
    continue
  }
  const guide = SLOT_GUIDE[item.category] ?? SLOT_GUIDE.accessory!
  const genders: (GenderId | undefined)[] = GENDERED_SLOTS.includes(item.category) ? GENDER_LIST : [undefined]
  const hasBack = item.visual.kind === 'outfit' && Boolean(item.visual.back)
  for (const gender of genders) {
    const suffix = gender ? `_${gender}` : ''
    const who = gender ? `${GENDER_WORD[gender]}用` : '男女共通'
    const base = `base/base_${gender ?? 'boy'}.png`
    const genderNote =
      gender === 'boy' && /スカート/.test(item.name)
        ? '男の子用は、同じ色・柄のハーフパンツ（または袴風）にする。'
        : gender
          ? `${GENDER_WORD[gender]}が着て似合う形にする（色・柄・モチーフは男女で同じにする）。`
          : '男の子にも女の子にも合う形にする（1 枚を男女で使う）。'
    assets.push({
      file: `items/${item.itemId}${suffix}.png`,
      group,
      title: `${guide.word}「${item.name}」（${who}${hasBack ? '・前' : ''}）`,
      layer: 'item_front',
      slot: item.category,
      itemId: item.itemId,
      gender,
      attach: [base],
      prompt: block([
        `添付の基準の体${gender ? `（${GENDER_WORD[gender]}）` : ''}に着せる「${guide.word}」だけを描いてください。`,
        ...itemLines(item),
        `描くもの：${guide.draw}${hasBack ? '体の前に見える部分（えり・留め具・肩ひもなど）だけを描く。背中側（体の後ろに広がる部分）は別の絵にする。' : ''}`,
        genderNote,
        '共通ルール：',
        bullets(LAYER_RULES),
      ]),
    })
  }
  if (hasBack) {
    assets.push({
      file: `items/${item.itemId}_back.png`,
      group,
      title: `${guide.word}「${item.name}」（男女共通・後ろ）`,
      layer: 'item_back',
      slot: item.category,
      itemId: item.itemId,
      attach: ['base/base_boy.png', `items/${item.itemId}${GENDERED_SLOTS.includes(item.category) ? '_boy' : ''}.png`],
      prompt: block([
        `添付の基準の体の「後ろ」に広がる部分（マントのすそ・リュック本体など）だけを描いてください。アイテム「${item.name}」の背中側です。`,
        ...itemLines(item),
        '添付の「前」の絵と自然につながる形・色にする。体より奥に重ねるので、体に隠れる部分も描いてよい。体・前の部分は描かない。',
        '共通ルール：',
        bullets(LAYER_RULES),
      ]),
    })
  }
}

// ---- 書き出し ----
mkdirSync(outDir, { recursive: true })
const groups = [...new Set(assets.map((a) => a.group))]
const count = (g: string) => assets.filter((a) => a.group === g).length
const itemCount = (source: ItemMaster['acquisitionType']) => [...ITEMS.values()].filter((i) => i.acquisitionType === source).length

const md = [
  '# EhimeWalk キャラクター・装備のドット絵のプロンプト（GPT の画像生成に送る）',
  '',
  '`frontend/scripts/art/build-art-prompts.ts` がアプリのデータから作ったファイルです（手で直さない）。アイテムを足したら、もう一度作り直します。',
  '',
  '## 作る枚数',
  '',
  '| まとまり | 枚数 |',
  '|---|---|',
  ...groups.map((g) => `| ${g} | ${count(g)} |`),
  `| 合計 | ${assets.length} |`,
  '',
  `装備は全部で ${ITEMS.size} 個（初期 ${itemCount('starter')}・ガチャ ${itemCount('gacha')}・現地の限定 ${itemCount('spot')}）。服（上・下）は男女で 1 枚ずつ、それ以外（帽子・靴・アクセサリー・ペット・背景）は男女共通の 1 枚です。マント・リュックなどは、体の前と後ろの 2 枚に分けます。`,
  '',
  '## ドット絵で描いてもらうために',
  '',
  `すべてのプロンプトの最初と最後に「ドット絵（ピクセルアート）で描く」ことを書いています。マス目（横 ${GRID.w} × 縦 ${GRID.h} マス、1 マス ${PIXEL}px）も決めているので、点の大きさがそろい、重ねたときもずれにくくなります。`,
  '',
  '- 最初の 1 枚は、**アプリのいまのドット絵のキャラの画面写真（スクリーンショット）を添付**して「この雰囲気のドット絵で」と頼むと、ドット絵になりやすくなります。',
  '- それでもふつうのイラストになったときは、同じ会話で次の文を送って作り直してもらってください。',
  '',
  '```text',
  `ドット絵になっていません。横 ${GRID.w} × 縦 ${GRID.h} マスの方眼に、1 マス ${PIXEL}×${PIXEL}px の正方形の点だけで描き直してください。グラデーション・ぼかし・アンチエイリアスは使わず、ベタ塗りと 1 マスの焦げ茶のふちどりだけにしてください。キャラの位置・大きさ・ポーズは変えないでください。`,
  'Redo it as true pixel art: hard square pixels on a fixed grid, nearest-neighbor upscaled, flat colors only, no anti-aliasing, no gradients.',
  '```',
  '',
  '- 1 枚できるたびに拡大して見て、四角い点の集まりになっているかを確かめてください。',
  '',
  '## 進め方',
  '',
  '1. **基準の体を作る**（`base/base_boy.png` → `base/base_girl.png`）。これがすべての絵の位置合わせの元になります。ドット絵になっているか、気に入るかを確かめて、作り直してください。',
  '2. **ほかの絵は、毎回「添付」の画像をいっしょに送ります**。添付がないと、位置や大きさがずれて、重ねたときに合いません。',
  '3. **色違い（肌・目・髪の色）は、最初の 1 枚を添付して「色だけ変えて、形は変えないで」と頼む**と、そろいやすくなります。',
  '4. できた画像は、下の「ファイル名」で保存します（`docs/art/art-manifest.json` に一覧があります）。',
  '5. 少しずつ作って、まとまったら送ってください。画面に組み込むときに、位置のずれは合わせます。',
  '',
  'おすすめの順番：基準の体 → 体・顔・髪（よく使う色から）→ 初期装備 → ガチャ → 現地の限定装備。',
  '',
  '## 重ね方（画面に組み込むときの順番。下から）',
  '',
  '背景 → 装備の後ろ（マントなど）→ 後ろ髪 → 体 → 顔 → 下半身 → 靴 → 上半身 → 前髪 → 頭 → アクセサリー。ペットはキャラの横に別に置きます。',
  '',
  ...groups.flatMap((g) => [
    `## ${g}`,
    '',
    ...assets
      .filter((a) => a.group === g)
      .flatMap((a) => [
        `### ${a.title}`,
        '',
        `- ファイル名：\`${a.file}\``,
        a.attach.length ? `- 添付する画像：${a.attach.map((f) => `\`${f}\``).join('、')}` : '- 添付する画像：なし',
        '',
        '```text',
        // ドット絵の指示を、プロンプトの最初と最後に必ず入れる
        [...PIXEL_HEADER, a.prompt, ...PIXEL_FOOTER].join('\n'),
        '```',
        '',
      ]),
  ]),
].join('\n')

writeFileSync(join(outDir, 'illustration-prompts.md'), md)
writeFileSync(
  join(outDir, 'art-manifest.json'),
  JSON.stringify(
    {
      note: 'build-art-prompts.ts が作った一覧（手で直さない）。file は frontend/public/art/ からの場所',
      canvas: CANVAS,
      petCanvas: PET_CANVAS,
      /** ドット絵の 1 マスの大きさ（px）とマス目の数。組み込むときは 1/PIXEL に縮めてから、にじまないように拡大する */
      pixel: PIXEL,
      grid: GRID,
      petGrid: PET_GRID,
      genderedSlots: GENDERED_SLOTS,
      assets: assets.map(({ prompt: _prompt, ...rest }) => rest),
    },
    null,
    1,
  ) + '\n',
)
console.log(`assets: ${assets.length}`)
for (const g of groups) console.log(`  ${g}: ${count(g)}`)
