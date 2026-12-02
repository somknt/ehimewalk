// 観光スポットのマスタデータ。説明は情報源を確認したうえで要約して登録する（docs/evidence.md）。
// 座標はチェックイン判定に使うため、誰でも安全に立ち入れる公開エリアに置く。
// 地域は全国地方公共団体コードで表し、他の市町・他県のデータを追加できるようにしている。
import type { TouristSpot } from '../domain/types'
import { EXISTING_SPOT_UPDATES, GENERATED_SPOTS } from './generated/majorSpots'

export const EHIME_PREFECTURE_CODE = '38'

/** 最初に登録した 13 か所（ID・座標・半径は変えない。ランクなどの更新は generated/majorSpots.ts の EXISTING_SPOT_UPDATES） */
const BASE_SPOTS: readonly TouristSpot[] = [
  {
    spotId: 'matsuyama_castle',
    name: '松山城',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38201',
    municipality: '松山市',
    address: '愛媛県松山市丸之内1',
    latitude: 33.8456,
    longitude: 132.7656,
    checkinRadiusM: 150,
    tier: 'large',
    kind: 'landmark',
    tags: ['歴史', '城', '絶景'],
    description:
      '松山市の中心部、標高132mの勝山の山頂に本丸を置く平山城です。江戸時代までに建てられた天守が今も残る全国12城（現存12天守）の一つです。',
    guide: {
      history: '加藤嘉明が勝山の山頂に城を築いたのが始まりで、「松山」という地名も嘉明の命名とされています。',
      culture: '天守は親藩の松平家が建てたもので、現存12天守の中で唯一、瓦に「葵の御紋」が付いています。',
    },
    rewardItemId: 'head_castle_kabuto',
    nearbySpotIds: ['dogo_onsen_honkan', 'bansuisou'],
    sources: [
      {
        label: '松山市公式ホームページ「松山城総合案内」',
        url: 'https://www.city.matsuyama.ehime.jp/kanko/kankoguide/shitestukoen/matsuyamajyo/sougouannnai.html',
      },
      { label: '松山城公式サイト「観覧ガイド」', url: 'https://www.matsuyamajo.jp/guide/' },
      { label: '松山城公式サイト「天守」', url: 'https://www.matsuyamajo.jp/discover/tenshu.html' },
      { label: 'nippon.com「日本100名城 愛媛県・松山城」', url: 'https://www.nippon.com/ja/guide-to-japan/castle00138081/' },
    ],
  },
  {
    spotId: 'dogo_onsen_honkan',
    name: '道後温泉本館',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38201',
    municipality: '松山市',
    address: '愛媛県松山市道後湯之町5-6',
    latitude: 33.852,
    longitude: 132.7864,
    checkinRadiusM: 100,
    tier: 'large',
    kind: 'culture',
    tags: ['温泉', '歴史', '文化'],
    description:
      '日本最古といわれる道後温泉のシンボルです。明治27年に改築された建物で、平成6年に公衆浴場として初めて国の重要文化財に指定されました。',
    guide: {
      history:
        '道後温泉は約3000年の歴史を持つといわれます。本館は平成31年1月から保存修理工事が行われ、令和6年12月に完了しました。',
      culture: '夏目漱石の小説『坊っちゃん』に登場する温泉としても知られています。',
    },
    rewardItemId: 'top_onsen_yukata',
    nearbySpotIds: ['matsuyama_castle', 'shiki_museum', 'ishiteji'],
    sources: [
      { label: '道後温泉 公式サイト', url: 'https://dogo.jp/' },
      { label: '道後温泉 公式サイト「道後温泉本館」', url: 'https://dogo.jp/onsen/honkan' },
      { label: 'nippon.com「入湯できる国重要文化財『道後温泉本館』」', url: 'https://www.nippon.com/ja/guide-to-japan/gu900285/' },
    ],
  },
  {
    spotId: 'imabari_castle',
    name: '今治城',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38202',
    municipality: '今治市',
    address: '愛媛県今治市通町3-1-3',
    latitude: 34.0656,
    longitude: 133.0054,
    checkinRadiusM: 150,
    tier: 'large',
    kind: 'landmark',
    tags: ['歴史', '城', '海'],
    description:
      '築城の名手・藤堂高虎が築いた海岸平城です。全国的にも珍しく、堀に海水を引き入れています。別名は吹揚城（ふきあげじょう）です。',
    guide: {
      history: '慶長7年（1602年）に藤堂高虎が築城に着手しました。平成19年には鉄御門（くろがねごもん）が再建されています。',
      culture: '5層6階の天守は、展望台と展示室になっています。',
    },
    rewardItemId: 'head_pirate_hat',
    nearbySpotIds: [],
    sources: [
      { label: '今治市「今治城について」', url: 'https://www.city.imabari.ehime.jp/museum/imabarijo/about/' },
      { label: '今治市 観光スポット「今治城」', url: 'https://www.city.imabari.ehime.jp/kanko/spot/?a=106' },
    ],
  },
  {
    spotId: 'shimonada_station',
    name: '下灘駅',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38210',
    municipality: '伊予市',
    address: '愛媛県伊予市双海町大久保',
    // 座標は公開資料からの概略値（docs/evidence.md）。現地での確認は未実施
    latitude: 33.65523,
    longitude: 132.58933,
    checkinRadiusM: 100,
    tier: 'large',
    kind: 'landmark',
    tags: ['絶景', '海'],
    description:
      'JR予讃線の無人駅で、プラットホームから伊予灘の海が見えます。夕日の撮影スポットとして知られ、青春18きっぷのポスターにも何度も取り上げられています。',
    guide: {
      culture: '毎年9月には、夕日を背景にした「夕焼けプラットホームコンサート」が開かれています。',
    },
    rewardItemId: 'accessory_sunset_mantle',
    nearbySpotIds: [],
    sources: [
      { label: '伊予市「JR下灘駅」', url: 'https://www.city.iyo.lg.jp/machizukuri/kanko/guidemap/jrshimonada.html' },
      { label: 'いよ観ネット「JR下灘駅」', url: 'https://www.iyokannet.jp/spot/3580' },
    ],
  },
  {
    spotId: 'uwajima_castle',
    name: '宇和島城',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38203',
    municipality: '宇和島市',
    address: '愛媛県宇和島市丸之内1',
    // 座標は公開資料からの天守付近の概略値（docs/evidence.md）。現地での確認は未実施
    latitude: 33.21948,
    longitude: 132.56524,
    checkinRadiusM: 150,
    tier: 'large',
    kind: 'landmark',
    tags: ['歴史', '城', '絶景'],
    description:
      '藤堂高虎が築き、伊達家の2代宗利が大改修した城です。三重三階の天守は国の重要文化財で、現存12天守の一つです。',
    guide: {
      history: '天守が今の形に建て替えられたのは、伊達宗利が城を大改修した寛文年間（1661〜72年）です。',
      culture: '天守の3階からは宇和島湾を眺められます。',
    },
    rewardItemId: 'top_samurai_armor',
    nearbySpotIds: [],
    sources: [
      { label: '宇和島市「国指定 宇和島城天守」', url: 'https://www.city.uwajima.ehime.jp/site/sizen-bunka/1tensyu.html' },
      { label: '愛媛県「えひめの文化財」', url: 'https://www.pref.ehime.jp/ehimenotakara/16.html' },
    ],
  },

  // ---- 中スポット（大スポットほどの知名度はないが、それなりに大きく知られた場所。限定アイテムはなく、コインがもらえる） ----
  // 座標は OpenStreetMap（Nominatim）で調べた建物・敷地の位置（docs/evidence.md）。現地での確認は未実施
  {
    spotId: 'bansuisou',
    name: '萬翠荘',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38201',
    municipality: '松山市',
    address: '愛媛県松山市一番町3丁目3-7',
    latitude: 33.84247,
    longitude: 132.7682,
    checkinRadiusM: 80,
    tier: 'medium',
    kind: 'culture',
    tags: ['歴史', '文化', '建築'],
    description:
      '大正11年（1922年）に、旧松山藩主の子孫・久松定謨（さだこと）伯爵が別邸として建てたフランス風の洋館です。松山城の城山の南のふもとにあり、平成23年に国の重要文化財に指定されました。',
    guide: {
      history: '設計は建築家の木子七郎で、当時活躍していた木彫家・洋画家・装飾ガラス作家なども建設に参加しました。',
    },
    rewardItemId: null,
    nearbySpotIds: ['matsuyama_castle'],
    sources: [
      { label: '萬翠荘 公式サイト「萬翠荘について」', url: 'https://bansuisou.org/about/' },
      { label: '萬翠荘 公式サイト「来館案内・アクセス」', url: 'https://bansuisou.org/information/' },
      { label: '文化遺産オンライン「萬翠荘（旧久松家別邸）」', url: 'https://online.bunka.go.jp/heritages/detail/246220' },
    ],
  },
  {
    spotId: 'ishiteji',
    name: '石手寺',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38201',
    municipality: '松山市',
    address: '愛媛県松山市石手2丁目9-21',
    latitude: 33.84677,
    longitude: 132.79639,
    checkinRadiusM: 100,
    tier: 'medium',
    kind: 'culture',
    tags: ['歴史', '寺', '文化'],
    description:
      '四国八十八か所の第51番札所です。寺伝では神亀5年（728年）に伽藍が建てられたとされ、文保2年（1318年）に建てられたと伝わる二王門は国宝です。',
    guide: {
      culture: '二王門は全国の楼門の中でも屈指の作品とされ、門の左右には重要文化財の木造金剛力士立像が安置されています。',
    },
    rewardItemId: null,
    nearbySpotIds: ['dogo_onsen_honkan'],
    sources: [
      {
        label: '松山市公式ホームページ「石手寺二王門」',
        url: 'https://www.city.matsuyama.ehime.jp/kanko/kankoguide/rekishibunka/bunkazai/kuni/isiteji_nioumon.html',
      },
      { label: '愛媛県「えひめの文化財（石手寺）」', url: 'https://www.pref.ehime.jp/ehimenotakara/01.html' },
    ],
  },
  {
    spotId: 'shiki_museum',
    name: '松山市立子規記念博物館',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38201',
    municipality: '松山市',
    address: '愛媛県松山市道後公園1-30',
    latitude: 33.8497,
    longitude: 132.78705,
    checkinRadiusM: 80,
    tier: 'medium',
    kind: 'culture',
    tags: ['文化', '歴史', '文学'],
    description: '道後公園の中にある、正岡子規について学べる文学の博物館です。子規に関係する資料を7万点近く収蔵しています。',
    guide: {},
    rewardItemId: null,
    nearbySpotIds: ['dogo_onsen_honkan'],
    sources: [
      { label: '松山市立子規記念博物館「施設概要」', url: 'https://shiki-museum.com/aboutus/overview.php' },
      { label: '松山市立子規記念博物館「館長あいさつ」', url: 'https://shiki-museum.com/aboutus/greeting.php' },
      {
        label: '松山市公式ホームページ「子規記念博物館 キッズページ」',
        url: 'https://www.city.matsuyama.ehime.jp/shisetsu/bunka/sikihaku/kidssikihaku/kids_shikihaku_HP.html',
      },
    ],
  },
  {
    spotId: 'ozu_castle',
    name: '大洲城',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38207',
    municipality: '大洲市',
    address: '愛媛県大洲市大洲903',
    latitude: 33.50955,
    longitude: 132.54113,
    checkinRadiusM: 120,
    tier: 'medium',
    kind: 'landmark',
    tags: ['歴史', '城'],
    description:
      '肱川のほとりの小高い丘に築かれた平山城です。4層4階の天守は、明治期の古写真や江戸期の木組の模型（天守雛形）などをもとに、平成16年（2004年）に木造で復元されました。',
    guide: {
      history: '天守の復元は、大洲城を愛する地元の人たちの保護活動と、市民などからの寄付によって実現しました。',
      culture: '江戸時代から残る櫓が4棟あり、台所櫓と高欄櫓は渡櫓で天守とつながっています。',
    },
    rewardItemId: null,
    nearbySpotIds: [],
    sources: [
      { label: '大洲城公式ウェブサイト「大洲城について」', url: 'https://ozucastle.jp/ozu_castle/' },
      { label: '大洲城公式ウェブサイト「お問い合わせ」（所在地）', url: 'https://ozucastle.jp/contact/' },
      { label: '大洲市ホームページ「大洲城」', url: 'https://www.city.ozu.ehime.jp/site/kanko/1223.html' },
    ],
  },
  {
    spotId: 'uchikoza',
    name: '内子座',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38422',
    municipality: '内子町',
    address: '愛媛県喜多郡内子町内子2102',
    latitude: 33.55144,
    longitude: 132.65017,
    checkinRadiusM: 80,
    tier: 'medium',
    kind: 'culture',
    tags: ['歴史', '文化'],
    description:
      '木蝋や生糸の生産で栄えた大正5年（1916年）に建てられた芝居小屋で、国の重要文化財です。2024年9月から、耐震補強を含む改修工事のため約4年間休館しています（外観は周りの道から見られます）。',
    guide: {},
    rewardItemId: null,
    nearbySpotIds: [],
    sources: [
      { label: '内子町ホームページ「内子座」', url: 'https://www.town.uchiko.ehime.jp/site/uchikoza/' },
      { label: '文化遺産オンライン「内子座」', url: 'https://online.bunka.go.jp/heritages/detail/280463' },
      { label: 'いよ観ネット「内子座」（休館の案内）', url: 'https://www.iyokannet.jp/spot/615' },
    ],
  },
  {
    spotId: 'itoyama_park',
    name: '糸山公園（来島海峡展望館）',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38202',
    municipality: '今治市',
    address: '愛媛県今治市（しまなみ海道 今治側の糸山）',
    latitude: 34.11442,
    longitude: 132.97632,
    checkinRadiusM: 150,
    tier: 'medium',
    kind: 'landmark',
    tags: ['絶景', '海', '自然'],
    description:
      'しまなみ海道の今治側の拠点にある公園です。世界初の三連つり橋・来島海峡大橋と、日本三大急潮の一つの来島海峡を一望できます。',
    guide: {
      culture: '来島海峡展望館では、三連つり橋の仕組みや、この海域で活躍した村上海賊を紹介するパネルを展示しています。',
    },
    rewardItemId: null,
    nearbySpotIds: ['imabari_castle'],
    sources: [
      { label: '今治市 観光スポット「来島海峡展望館」', url: 'https://www.city.imabari.ehime.jp/kanko/spot/?a=95' },
      { label: 'いよ観ネット「糸山公園（来島海峡展望館）」', url: 'https://www.iyokannet.jp/spot/178' },
    ],
  },
  {
    spotId: 'maintopia_besshi',
    name: 'マイントピア別子（端出場エリア）',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38205',
    municipality: '新居浜市',
    address: '愛媛県新居浜市立川町707-3',
    latitude: 33.9005,
    longitude: 133.30935,
    checkinRadiusM: 150,
    tier: 'medium',
    kind: 'culture',
    tags: ['歴史', '産業遺産', '自然'],
    description:
      '別子銅山の跡地を活用して平成3年（1991年）にオープンした観光施設で、道の駅でもあります。端出場（はでば）エリアでは、トロッコ列車に乗って観光坑道を見学できます。',
    guide: {
      history:
        '山の中の東平（とうなる）エリアには、大正から昭和初期に別子銅山の採鉱本部が置かれた町の跡が残り、「東洋のマチュピチュ」と呼ばれています。',
    },
    rewardItemId: null,
    nearbySpotIds: [],
    sources: [
      { label: 'マイントピア別子 公式サイト', url: 'https://besshi.com/' },
      { label: 'マイントピア別子「端出場エリア」', url: 'https://besshi.com/hadeba/mine-train/' },
      { label: '新居浜市ホームページ「マイントピア別子 端出場ゾーン」', url: 'https://www.city.niihama.lg.jp/map/maintopia-hadeba.html' },
      { label: '国土交通省 四国地方整備局「東洋のマチュピチュ」', url: 'https://www.skr.mlit.go.jp/kikaku/88-kei/scenery/65_ehime.html' },
    ],
  },
  {
    spotId: 'tobeyaki_kaikan',
    name: '砥部焼伝統産業会館',
    prefectureCode: EHIME_PREFECTURE_CODE,
    municipalityCode: '38402',
    municipality: '砥部町',
    address: '愛媛県伊予郡砥部町大南335',
    latitude: 33.73909,
    longitude: 132.79193,
    checkinRadiusM: 80,
    tier: 'medium',
    kind: 'culture',
    tags: ['文化', '特産品'],
    description: '砥部焼の歴史的な資料や貴重な焼き物、現代の作品を展示している、砥部焼の宝庫です。',
    guide: {
      specialties: '館内では、約80軒の窯元の作品を展示・販売しています。',
    },
    rewardItemId: null,
    nearbySpotIds: [],
    sources: [
      {
        label: '砥部町公式ホームページ「砥部焼伝統産業会館」',
        url: 'https://www.town.tobe.ehime.jp/soshikikarasagasu/shoukoukannkouka/kankou/9/552.html',
      },
      { label: '愛媛県「砥部焼伝統産業会館」', url: 'https://www.pref.ehime.jp/site/chuyo/4724.html' },
    ],
  },
]

/** 休館中なども含む、すべての中・大スポット（訪問の記録を表示するときに使う） */
export const ALL_SPOTS: readonly TouristSpot[] = [
  ...BASE_SPOTS.map((spot) => ({ ...spot, ...EXISTING_SPOT_UPDATES[spot.spotId] })),
  ...GENERATED_SPOTS,
]

/** いまチェックインできる中・大スポット（地図・一覧・図鑑・AI クエストの候補） */
export const SPOTS: readonly TouristSpot[] = ALL_SPOTS.filter((spot) => spot.isActive !== false)

/**
 * スポットデータの版。AI クエストのキャッシュのキーに含め、スポットを追加・修正したら上げる
 * （古いデータで作った提案を使い回さないため）
 */
export const SPOT_DATA_VERSION = '2026-12-02.1'

/** AI 散策クエストで選べるジャンル。tags は、そのジャンルに合うスポットのタグ（空はすべてのスポット） */
export const QUEST_GENRES = [
  { id: 'sightseeing', label: '観光', tags: [] },
  { id: 'history', label: '歴史', tags: ['歴史', '城'] },
  { id: 'nature', label: '自然', tags: ['絶景', '海', '自然'] },
  { id: 'gourmet', label: 'グルメ', tags: ['グルメ', '特産品'] },
  { id: 'any', label: 'おまかせ', tags: [] },
] as const satisfies readonly { id: string; label: string; tags: readonly string[] }[]

export type QuestGenreId = (typeof QUEST_GENRES)[number]['id']

export function getQuestGenre(id: string) {
  return QUEST_GENRES.find((genre) => genre.id === id)
}

const SPOTS_BY_ID: ReadonlyMap<string, TouristSpot> = new Map(ALL_SPOTS.map((spot) => [spot.spotId, spot]))

/** スポットを ID で探す（休館中のスポットも返す。isActive で確かめる） */
export function getSpot(spotId: string): TouristSpot | undefined {
  return SPOTS_BY_ID.get(spotId)
}

/** AI クエストで選べる興味ジャンル（登録スポットのタグから作る） */
export const QUEST_INTERESTS: readonly string[] = [...new Set(SPOTS.flatMap((spot) => spot.tags))]
