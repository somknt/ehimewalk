// ドット絵（GPT の画像生成）に送るプロンプトを、アプリのデータから作る。
//   npx jiti scripts/art/build-art-prompts.ts   （frontend で実行）
// 出力（docs/art/）：
//   README.md                  … 進め方・枚数・重ね方（最初に読む）
//   1-character.md など         … 種類ごとのプロンプト。1 つ送れば 1 枚描けるように、画風と決まりを毎回入れる
//   art-manifest.json          … 作る画像の一覧（ファイル名・重ね方）。あとで画面に組み込むときに使う
// アイテムを足したり名前を変えたりしたら、もう一度実行する（手で直さない）
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS, type ItemMaster } from '../../src/data/items'
import { getSpot } from '../../src/data/spots'
import type { EquipSlot, GenderId, Rarity } from '../../src/domain/types'
import { EYE_COLORS, GENDERS, HAIR_COLORS, HAIR_STYLES, OUTLINE, SKIN_TONES } from '../../src/features/character/sprites'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const outDir = join(root, 'docs', 'art')

// ---- 大きさとドット絵のマス目（画面に組み込むときも、この決まりで重ねる） ----
const CANVAS = '1024×1536'
const PET_CANVAS = '1024×1024'
const PIXEL = 16
const GRID = { w: 1024 / PIXEL, h: 1536 / PIXEL }
const PET_GRID = { w: 1024 / PIXEL, h: 1024 / PIXEL }
/** 性別ごとに描き分けるスロット（服）。それ以外は男女共通の 1 枚 */
const GENDERED_SLOTS: readonly EquipSlot[] = ['top', 'bottom']
const GENDER_LIST = Object.keys(GENDERS) as GenderId[]
const GENDER_WORD: Record<GenderId, string> = { boy: '男の子', girl: '女の子' }

const SLOT_WORD: Partial<Record<EquipSlot, string>> = {
  head: '頭にかぶるもの',
  top: '上半身の服',
  bottom: '下半身の服',
  shoes: '靴',
  accessory: 'アクセサリー',
}
/** 装備の種類ごとの描き方（そのアイテムの種類の 1 行だけを入れる） */
const SLOT_DRAW: Partial<Record<EquipSlot, string>> = {
  head: '頭の上にかぶる部分だけ。ショート・ボブ・ロングのどの髪の上にかぶっても合う形。',
  top: '首もとから腰まで（袖を含む）。腕・手・首は描かない。',
  bottom: '腰から下。脚・靴は描かない。',
  shoes: '足首から下を左右とも。',
  accessory: '首・胸もと・肩・腰などに付ける小物だけ。',
}

const RARITY_STYLE: Record<Rarity, string> = {
  N: 'シンプルで日常的、飾りは少なめ',
  R: 'ワンポイントの飾りや模様、白いふちどり',
  SR: '豪華、金色のふちどりや細かい模様',
  SSR: '伝説級、金色と光の粒（キャラより目立ちすぎない）',
}

// ---- 画風と決まり（1 つのプロンプトだけで 1 回で描けるよう、毎回入れる） ----
// 雰囲気は、スーパーファミコンのゼルダ・ドラクエのフィールドのキャラ。似せるのは画風だけで、キャラはオリジナル（既存のキャラに似せない）
const DOT_HEAD = [
  '【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】',
  'Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.',
]
const CHARACTER_STYLE =
  '画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。'
/** 顔の決まり（キャラ・ペット）。目だけで表情を伝える */
const FACE_RULE =
  '顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。'
const pixelRule = (grid: { w: number; h: number }) =>
  `描き方：横 ${grid.w} × 縦 ${grid.h} マスの方眼に、1 マス ${PIXEL}px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（${OUTLINE}）、色は 16 色くらいまで。文字・ロゴは入れない。`
/** 体に重ねる絵（基準の体のあと）の決まり */
const LAYER_RULE = `大きさ：${CANVAS}、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。`
const SPOT_RULE = 'そのスポットらしさが一目でわかるデザインに（実在の建物・人物をそのまま描かず、色・形・模様に取り入れる）。'

/** 体に重ねる絵のプロンプト：画風 → 頼むもの → 決まり */
const layerPrompt = (body: (string | false | undefined)[], withFace = false) =>
  [...DOT_HEAD, CHARACTER_STYLE, ...body, withFace && FACE_RULE, pixelRule(GRID), LAYER_RULE].filter(Boolean).join('\n')

// ---- 作る画像の一覧（種類ごとのファイルに分ける） ----
type DocId = 'character' | 'equip' | 'spot-top' | 'spot-head' | 'spot-other' | 'pet-bg'
const DOCS: Record<DocId, { file: string; title: string; lead: string }> = {
  character: {
    file: '1-character.md',
    title: 'キャラクター（基準の体・体・顔・髪）',
    lead: '最初に作るファイルです。いちばん上の「基準の体（男の子）」が、ほかのすべての絵の位置合わせの元になります。',
  },
  equip: { file: '2-equipment.md', title: '装備（初期装備・ガチャ）', lead: 'キャラクターを作るときに選べる服と、ガチャで出る装備です。' },
  'spot-top': {
    file: '3-spot-tops.md',
    title: '現地の限定装備：上半身の服',
    lead: '観光スポットを訪れると交換できる、上半身の服です（男の子用・女の子用）。',
  },
  'spot-head': {
    file: '4-spot-heads.md',
    title: '現地の限定装備：頭にかぶるもの',
    lead: '観光スポットを訪れると交換できる、帽子・兜・冠などです（男女共通）。',
  },
  'spot-other': {
    file: '5-spot-accessories.md',
    title: '現地の限定装備：アクセサリー・マント・靴',
    lead: '観光スポットを訪れると交換できる、アクセサリー・マント・リュック・靴です（男女共通）。',
  },
  'pet-bg': { file: '6-pets-backgrounds.md', title: 'ペットと背景', lead: 'キャラクターの横に並ぶペットと、キャラクターの後ろの背景です。' },
}

interface Asset {
  file: string
  doc: DocId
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

// 1. 基準の体（最初に作る。ほかのすべての絵の位置合わせに使う）
for (const gender of GENDER_LIST) {
  assets.push({
    file: `base/base_${gender}.png`,
    doc: 'character',
    title: `基準の体（${GENDER_WORD[gender]}）`,
    layer: 'base_reference',
    gender,
    attach: [`reference/ref_${gender}.png`, ...(gender === 'girl' ? ['base/base_boy.png'] : [])],
    prompt: [
      ...DOT_HEAD,
      CHARACTER_STYLE,
      `スマホゲーム「EhimeWalk」（愛媛を歩いて冒険する）の主人公の「基準の体」（${GENDER_WORD[gender]}）を描いてください。`,
      '添付 1 枚目は、いまのキャラ（小さなドット絵を拡大したもの）。頭身・体形・ポーズ・雰囲気はこのままで、点を細かくして質を上げる（髪の束・服のしわ・ハイライトが描ける細かさ）。口と鼻は描かない。',
      gender === 'girl' ? '添付 2 枚目の男の子の基準の体と、立ち位置・頭と体の大きさ・ポーズをまったく同じにする。目に 1 マスのまつげを付けて、女の子らしく。' : '',
      'まっすぐ立ち、腕は体から少し離して下ろし、足は少し開く。横の真ん中に立ち、頭のてっぺんは上から 16 マス目、足の裏は下から 6 マス目。',
      `肌 ${SKIN_TONES.light.S}、髪は茶色（${HAIR_COLORS.brown.H}）のショート、目は茶色（${EYE_COLORS.brown.E}）。白いタンクトップと短パンだけ、はだし。`,
      FACE_RULE,
      pixelRule(GRID),
      `大きさ：${CANVAS}、背景は透明の PNG。`,
    ]
      .filter(Boolean)
      .join('\n'),
  })
}

// 2. 体（肌の色）・顔（目の色）・髪（髪型 × 色）
for (const gender of GENDER_LIST) {
  const who = GENDER_WORD[gender]
  for (const [skinId, skin] of Object.entries(SKIN_TONES)) {
    assets.push({
      file: `base/body_${gender}_${skinId}.png`,
      doc: 'character',
      title: `体（${who}・肌「${skin.label}」）`,
      layer: 'body',
      gender,
      attach: [`base/base_${gender}.png`],
      prompt: layerPrompt([`添付の基準の体（${who}）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は ${skin.S}。白いインナーと耳は残す。`]),
    })
  }
  for (const [eyeId, eye] of Object.entries(EYE_COLORS)) {
    assets.push({
      file: `base/face_${gender}_${eyeId}.png`,
      doc: 'character',
      title: `目（${who}・目「${eye.label}」）`,
      layer: 'face',
      gender,
      attach: [`base/base_${gender}.png`],
      prompt: layerPrompt(
        [`添付の基準の体（${who}）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は ${eye.E}${gender === 'girl' ? '。1 マスのまつげを付ける' : ''}。`],
        true,
      ),
    })
  }
  for (const [styleId, style] of Object.entries(HAIR_STYLES)) {
    const shape =
      styleId === 'short'
        ? `${who}らしいショート（耳が少し見える）`
        : styleId === 'bob'
          ? `${who}らしいボブ（あご下くらい）`
          : `${who}らしいロング（胸のあたりまで${gender === 'boy' ? '。後ろで1つに結んでもよい' : ''}）`
    for (const [colorId, color] of Object.entries(HAIR_COLORS)) {
      const hasBack = styleId !== 'short'
      const front = `base/hair_${gender}_${styleId}_${colorId}_front.png`
      assets.push({
        file: front,
        doc: 'character',
        title: `髪・前（${who}・${style.label}・${color.label}）`,
        layer: 'hair_front',
        gender,
        attach: [`base/base_${gender}.png`],
        prompt: layerPrompt([
          `添付の基準の体（${who}）にかぶせる髪（顔より手前の部分）だけを描いてください。${shape}。色は ${color.H}、影は ${color.h}。${hasBack ? '後ろ髪は描かない。' : ''}`,
        ]),
      })
      if (hasBack) {
        assets.push({
          file: `base/hair_${gender}_${styleId}_${colorId}_back.png`,
          doc: 'character',
          title: `髪・後ろ（${who}・${style.label}・${color.label}）`,
          layer: 'hair_back',
          gender,
          attach: [`base/base_${gender}.png`, front],
          prompt: layerPrompt([
            `添付の基準の体（${who}）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（${color.H}、影 ${color.h}）。前髪は描かない。`,
          ]),
        })
      }
    }
  }
}

// 3. 装備（アイテム）・ペット・背景
/** 手作りの絵の色（いまのドット絵のパレット）。仮の絵（色は自動）のアイテムは出さない */
function itemColors(item: ItemMaster): string[] {
  if (item.artStatus === 'placeholder') return []
  const v = item.visual
  const palettes = v.kind === 'outfit' ? [v.front.palette, v.back?.palette ?? {}] : v.kind === 'pet' ? [v.sprite.palette] : []
  const colors = new Set<string>()
  for (const p of palettes) for (const [key, c] of Object.entries(p)) if (key !== 'O' && key !== 'E' && c !== OUTLINE) colors.add(c)
  return [...colors]
}

/** アイテムの説明（1 行）。限定装備はスポットとモチーフ */
function itemLine(item: ItemMaster): string {
  if (item.acquisitionType !== 'spot') return `「${item.name}」：${item.description}`
  const spot = item.spotId ? getSpot(item.spotId) : undefined
  const [, feature] = item.description.split('：')
  return `「${item.name}」：${spot ? `${spot.municipality}「${spot.name}」の記念の装備。` : ''}${feature ? `モチーフは${feature}。` : item.description}${SPOT_RULE}`
}

function detailLines(item: ItemMaster): string[] {
  const colors = itemColors(item)
  return [
    itemLine(item),
    `${colors.length ? `色：${colors.join('、')}。` : '色：モチーフに合う明るい色。'}レア度 ${item.rarity}（${RARITY_STYLE[item.rarity]}）。`,
  ]
}

function docOf(item: ItemMaster): DocId {
  if (item.visual.kind !== 'outfit') return 'pet-bg'
  if (item.acquisitionType !== 'spot') return 'equip'
  if (item.category === 'top') return 'spot-top'
  if (item.category === 'head') return 'spot-head'
  return 'spot-other'
}

const SOURCE_ORDER = ['starter', 'gacha', 'spot', 'login_bonus']
const sortedItems = [...ITEMS.values()].sort((a, b) => SOURCE_ORDER.indexOf(a.acquisitionType) - SOURCE_ORDER.indexOf(b.acquisitionType))

for (const item of sortedItems) {
  const doc = docOf(item)
  if (item.visual.kind === 'pet') {
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      title: `ペット「${item.name}」`,
      layer: 'pet',
      slot: 'pet',
      itemId: item.itemId,
      attach: ['base/base_boy.png'],
      prompt: [
        ...DOT_HEAD,
        '画風：90年代の家庭用RPG（16ビット機）の、主人公についてくる小さな相棒のような 2D ドット絵。',
        `主人公の横についてくるペットを 1 匹描いてください（添付の主人公は大きさの目安。絵には描かない。大きさは主人公のひざくらい）。`,
        ...detailLines(item),
        'ななめ前を向いて、ちょこんと立つか座る。',
        FACE_RULE,
        pixelRule(PET_GRID),
        `大きさ：${PET_CANVAS}、背景は透明の PNG。ペットは真ん中に全身（横 40 マスくらい）。`,
      ].join('\n'),
    })
    continue
  }
  if (item.visual.kind === 'background') {
    assets.push({
      file: `items/${item.itemId}.png`,
      doc,
      title: `背景「${item.name}」`,
      layer: 'background',
      slot: 'background',
      itemId: item.itemId,
      attach: ['base/base_boy.png'],
      prompt: [
        ...DOT_HEAD,
        '画風：90年代の家庭用RPG（16ビット機）のフィールドの風景のような 2D ドット絵。',
        '主人公の後ろに置く背景を描いてください（添付の主人公は大きさの目安。絵には描かない）。',
        ...detailLines(item),
        '人物・動物・文字は描かない。真ん中の下は、主人公が立てる地面や道にする。空・海・山もグラデーションにせず、2〜3 段の色の帯やドットの模様で表す。',
        pixelRule(GRID),
        `大きさ：${CANVAS}、透明にしない（画面いっぱいの風景）。`,
      ].join('\n'),
    })
    continue
  }
  const word = SLOT_WORD[item.category] ?? 'アクセサリー'
  const draw = SLOT_DRAW[item.category] ?? SLOT_DRAW.accessory
  const genders: (GenderId | undefined)[] = GENDERED_SLOTS.includes(item.category) ? GENDER_LIST : [undefined]
  const hasBack = item.visual.kind === 'outfit' && Boolean(item.visual.back)
  for (const gender of genders) {
    const who = gender ? `${GENDER_WORD[gender]}用` : '男女共通'
    assets.push({
      file: `items/${item.itemId}${gender ? `_${gender}` : ''}.png`,
      doc,
      title: `${word}「${item.name}」（${who}${hasBack ? '・前' : ''}）`,
      layer: 'item_front',
      slot: item.category,
      itemId: item.itemId,
      gender,
      attach: [`base/base_${gender ?? 'boy'}.png`],
      prompt: layerPrompt([
        `添付の基準の体${gender ? `（${GENDER_WORD[gender]}）` : ''}に着せる「${word}」${hasBack ? 'の「前」（体の前に見える、えり・留め具・肩ひもなど）' : ''}だけを描いてください（${who}）。${draw}`,
        ...detailLines(item),
        gender === 'boy' && /スカート/.test(item.name)
          ? '男の子用は、同じ色・柄のハーフパンツにする。'
          : gender
            ? `${GENDER_WORD[gender]}に似合う形に（色・柄は男女で同じ）。`
            : '男の子にも女の子にも合う形に。',
      ]),
    })
  }
  if (hasBack) {
    assets.push({
      file: `items/${item.itemId}_back.png`,
      doc,
      title: `${word}「${item.name}」（男女共通・後ろ）`,
      layer: 'item_back',
      slot: item.category,
      itemId: item.itemId,
      attach: ['base/base_boy.png', `items/${item.itemId}${GENDERED_SLOTS.includes(item.category) ? '_boy' : ''}.png`],
      prompt: layerPrompt([
        `「${item.name}」の「後ろ」（体の後ろに広がるマントのすそ・リュック本体など）だけを描いてください。添付の「前」とつながる形・色にする。体に隠れる部分も描いてよい。`,
        ...detailLines(item),
      ]),
    })
  }
}

// ---- 書き出し ----
mkdirSync(outDir, { recursive: true })
// 前の分け方のファイルを消して作り直す
for (const name of readdirSync(outDir)) if (name.endsWith('.md')) rmSync(join(outDir, name))

const FIX_MESSAGE = [
  `ドット絵になっていません。横 ${GRID.w} × 縦 ${GRID.h} マスの方眼に、1 マス ${PIXEL}px の正方形の点だけで描き直してください。グラデーション・ぼかし・アンチエイリアスは使わず、ベタ塗りと 1 マスの焦げ茶のふちどりだけ。口と鼻は描かない。位置・大きさ・ポーズは変えないでください。`,
  'Redo it as true retro 16-bit pixel art: hard square pixels on a fixed grid, flat colors only, no anti-aliasing, no gradients, eyes only (no mouth).',
].join('\n')

const docIds = Object.keys(DOCS) as DocId[]
const count = (id: DocId) => assets.filter((a) => a.doc === id).length

for (const id of docIds) {
  const def = DOCS[id]
  const list = assets.filter((a) => a.doc === id)
  const md = [
    `# ${def.title}（${list.length} 枚）`,
    '',
    def.lead,
    '',
    'プロンプトは 1 つ送れば 1 枚描けるようにしています（画風と決まりを毎回入れています）。書いてある「添付」の画像といっしょに送ってください。進め方は [README](README.md) にあります。',
    '',
    '`frontend/scripts/art/build-art-prompts.ts` が作ったファイルです（手で直さない）。',
    '',
    ...list.flatMap((a) => [
      `## ${a.title}`,
      '',
      `保存するファイル名：\`${a.file}\`${a.attach.length ? `　／　添付：${a.attach.map((f) => `\`${f}\``).join('、')}` : ''}`,
      '',
      '```text',
      a.prompt,
      '```',
      '',
    ]),
  ].join('\n')
  writeFileSync(join(outDir, def.file), md)
}

const itemCount = (source: ItemMaster['acquisitionType']) => [...ITEMS.values()].filter((i) => i.acquisitionType === source).length
const readme = [
  '# EhimeWalk キャラクター・装備のドット絵（GPT の画像生成に送るプロンプト）',
  '',
  '`frontend/scripts/art/build-art-prompts.ts` がアプリのデータから作ったファイルです（手で直さない）。アイテムを足したら、`frontend` で `npx jiti scripts/art/build-art-prompts.ts` を実行して作り直します。',
  '',
  '## 画風',
  '',
  'スーパーファミコンのゼルダ・ドラクエのフィールドを歩くキャラのような 2D ドット絵です（雰囲気だけ。キャラはオリジナル）。頭身はいまのキャラと同じ約 2 頭身で、点を細かくして質を上げます。顔は目が主役で、口と鼻は描きません（まゆ・ほっぺの赤みは、かわいく見えるなら入れてよい）。',
  '',
  '「基準の体」には、いまのキャラの画像（`reference/ref_boy.png`・`ref_girl.png`）を添付して、頭身と雰囲気を合わせます。',
  '',
  '## ファイル（この順に作る）',
  '',
  '| ファイル | 中身 | 枚数 |',
  '|---|---|---|',
  ...docIds.map((id) => `| [${DOCS[id].file}](${DOCS[id].file}) | ${DOCS[id].title} | ${count(id)} |`),
  `| | 合計 | ${assets.length} |`,
  '',
  `装備は全部で ${ITEMS.size} 個（初期 ${itemCount('starter')}・ガチャ ${itemCount('gacha')}・現地の限定 ${itemCount('spot')}）。上・下の服は男女で 1 枚ずつ、それ以外は男女共通の 1 枚。マント・リュックなどは「前」と「後ろ」の 2 枚に分けます。`,
  '',
  '## 進め方',
  '',
  '1. プロンプトを 1 つコピーして、書いてある「添付」の画像といっしょに送る。それだけで 1 枚描けます（最初の合図などは要りません）。',
  '2. できた画像を、書いてある「ファイル名」で保存する。',
  '3. 少しずつ送ってください。画面に組み込むときに、位置のずれは合わせます。',
  '',
  '最初は `1-character.md` の「基準の体（男の子）」です。ほかの絵は、これを添付して位置を合わせます。',
  '',
  '## ドット絵にならなかったとき',
  '',
  '同じ会話で、これを送って描き直してもらいます。',
  '',
  '```text',
  FIX_MESSAGE,
  '```',
  '',
  '色違い（肌・目・髪の色）は、最初の 1 枚を添付して「色だけ変えて、形は変えないで」と頼むと、形がそろいやすくなります。',
  '',
  '## 重ね方（画面に組み込むときの順番。下から）',
  '',
  `背景 → 装備の後ろ（マントなど）→ 後ろ髪 → 体 → 目 → 下半身 → 靴 → 上半身 → 前髪 → 頭 → アクセサリー。ペットはキャラの横に別に置きます。すべて ${CANVAS}（${GRID.w} × ${GRID.h} マス）で、同じ位置に重ねます。一覧は \`art-manifest.json\` にあります。`,
  '',
].join('\n')
writeFileSync(join(outDir, 'README.md'), readme)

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
for (const id of docIds) console.log(`  ${DOCS[id].file}: ${count(id)}`)
