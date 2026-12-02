// build-major-spots.mjs が docs/spot-research から作ったファイル（手で直さない）。2026-12-02T05:15:03.458Z
// 座標：© OpenStreetMap contributors（ODbL）。説明は公式情報を要約したもの
import type { EquipSlot, Rarity } from '../../domain/types'

export interface SpotItemSeed {
  itemId: string
  name: string
  category: EquipSlot
  rarity: Rarity
  spotId: string
  spotTier: 'large' | 'medium'
  /** マント・リュック：体の後ろにも描く */
  backLayer: boolean
  description: string
}

/** 中・大スポットの限定アイテム（絵は仮。data/items.ts で仮の絵を付ける） */
export const SPOT_ITEM_SEEDS: readonly SpotItemSeed[] = [
 {
  "itemId": "top_ehime_38201_01",
  "name": "飛鳥の華やか羽織",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38201_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "道後温泉別館 飛鳥乃湯泉：愛媛の伝統工芸で飾られた、飛鳥時代風の湯屋"
 },
 {
  "itemId": "top_ehime_38201_02",
  "name": "坊っちゃん列車の車掌服",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38201_02",
  "spotTier": "large",
  "backLayer": false,
  "description": "坊っちゃん列車：1888年に松山〜三津間で開業した伊予鉄道と、漱石の小説「坊っちゃん」"
 },
 {
  "itemId": "top_ishiteji",
  "name": "巡礼者の特別衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ishiteji",
  "spotTier": "large",
  "backLayer": false,
  "description": "石手寺：遍路の元祖・衛門三郎の伝説と、門前名物の焼きもち「おやき」"
 },
 {
  "itemId": "head_ehime_38201_03",
  "name": "明治の学生帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "坂の上の雲ミュージアム：松山出身の正岡子規・秋山好古・秋山真之が主人公の小説の舞台"
 },
 {
  "itemId": "top_bansuisou",
  "name": "洋館の貴族衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "bansuisou",
  "spotTier": "medium",
  "backLayer": false,
  "description": "萬翠荘：旧松山藩主家・久松家が大正時代に建てた洋館"
 },
 {
  "itemId": "top_shiki_museum",
  "name": "俳人の着物",
  "category": "top",
  "rarity": "R",
  "spotId": "shiki_museum",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松山市立子規記念博物館：近代俳句を始めた正岡子規の故郷・俳句のまち松山"
 },
 {
  "itemId": "head_ehime_38201_04",
  "name": "湯築城の武将兜",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道後公園：伊予の守護・河野氏が道後に築いた湯築城"
 },
 {
  "itemId": "head_ehime_38201_07",
  "name": "展望台の騎士帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松山総合公園：姉妹都市フライブルク（ドイツ）にちなむ城風の展望塔"
 },
 {
  "itemId": "top_ehime_38201_08",
  "name": "アスリートウェア",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38201_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松山中央公園：正岡子規に始まる「野球王国・愛媛松山」の歴史"
 },
 {
  "itemId": "head_ehime_38201_09",
  "name": "アーティストのベレー帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_09",
  "spotTier": "medium",
  "backLayer": false,
  "description": "愛媛県美術館：杉浦非水・畦地梅太郎・真鍋博など愛媛ゆかりの作家"
 },
 {
  "itemId": "top_ehime_38201_10",
  "name": "朱色の神社衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38201_10",
  "spotTier": "medium",
  "backLayer": false,
  "description": "伊佐爾波神社：朱塗りと金箔で飾られた、桃山風の八幡造の社殿"
 },
 {
  "itemId": "accessory_ehime_38201_11",
  "name": "金色の御守り",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38201_11",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松山東照宮：松山城下の鬼門を守るために伊予松山藩が造営した東照宮"
 },
 {
  "itemId": "accessory_ehime_38201_13",
  "name": "海辺の思い出マント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38201_13",
  "spotTier": "medium",
  "backLayer": true,
  "description": "梅津寺：ドラマのロケ地のハンカチの柵と、明治の坊っちゃん列車の実物"
 },
 {
  "itemId": "head_ehime_38201_15",
  "name": "鹿の角カチューシャ",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_15",
  "spotTier": "medium",
  "backLayer": false,
  "description": "鹿島：夫婦岩にかける長さ約40mの大注連縄と「伊予の二見」"
 },
 {
  "itemId": "head_ehime_38201_16",
  "name": "瀬戸内の船長帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38201_16",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松山観光港ターミナル：広島・呉と瀬戸内海で結ばれる松山の海の玄関口"
 },
 {
  "itemId": "top_ehime_38210_01",
  "name": "サンセットビーチ衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38210_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "ふたみシーサイド公園：日本の夕陽百選の双海町と、夕日が穴に収まる夕日のモニュメント"
 },
 {
  "itemId": "shoes_ehime_38210_03",
  "name": "山歩きの冒険靴",
  "category": "shoes",
  "rarity": "R",
  "spotId": "ehime_38210_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "谷上山公園：古くから「田神山」と呼ばれ、農業の神として信仰された山"
 },
 {
  "itemId": "accessory_ehime_38210_04",
  "name": "栗のポシェット",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38210_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅なかやま：中山町の特産品「栗」と、県内屈指のホタルの名所"
 },
 {
  "itemId": "top_ehime_38210_06",
  "name": "潮風のスポーツ服",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38210_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "しおさい公園：森の海岸から出る古代植物の化石「扶桑木」（県天然記念物）"
 },
 {
  "itemId": "accessory_ehime_38201_17",
  "name": "国宝本堂の守り札",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38201_17",
  "spotTier": "medium",
  "backLayer": false,
  "description": "太山寺：鎌倉時代の1305年に建てられた国宝の本堂"
 },
 {
  "itemId": "accessory_ehime_38201_18",
  "name": "子規の勉強机の文具",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38201_18",
  "spotTier": "medium",
  "backLayer": false,
  "description": "子規堂：子規の勉強部屋と、広場に残る坊っちゃん列車の客車"
 },
 {
  "itemId": "accessory_ehime_38201_19",
  "name": "潮風の夕日スカーフ",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38201_19",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 風早の郷 風和里：北条沖の斎灘でとれる魚介と、展望台から見る夕日"
 },
 {
  "itemId": "top_ehime_38215_03",
  "name": "舞台俳優の衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38215_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "坊っちゃん劇場：四国・瀬戸内の歴史や偉人を描く地域発のミュージカル"
 },
 {
  "itemId": "top_ehime_38215_06",
  "name": "桜模様の浴衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38215_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "ふるさと交流館さくらの湯：温泉総選挙の健康部門で2021年から毎年全国上位に入賞"
 },
 {
  "itemId": "top_ehime_38401_02",
  "name": "休日のカジュアル衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38401_02",
  "spotTier": "medium",
  "backLayer": false,
  "description": "松前公園：秋には「松前公園ハロウィンまつり」が開かれている"
 },
 {
  "itemId": "top_tobeyaki_kaikan",
  "name": "砥部焼模様の和装",
  "category": "top",
  "rarity": "SR",
  "spotId": "tobeyaki_kaikan",
  "spotTier": "large",
  "backLayer": false,
  "description": "砥部焼伝統産業会館：砥部焼は国の伝統的工芸品で、県の無形文化財"
 },
 {
  "itemId": "head_ehime_38402_02",
  "name": "夢のお城の王冠",
  "category": "head",
  "rarity": "SR",
  "spotId": "ehime_38402_02",
  "spotTier": "large",
  "backLayer": false,
  "description": "えひめこどもの城：とべ動物園との間をワイヤで渡る「とべもりジップライン」"
 },
 {
  "itemId": "accessory_ehime_38402_06",
  "name": "陶器のペンダント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38402_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "砥部町陶街道ゆとり公園：体育館は平成29年えひめ国体のバドミントン会場"
 },
 {
  "itemId": "head_ehime_38402_07",
  "name": "山里のしいたけ帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38402_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅ひろた：乾しいたけや冬の自然薯など広田地区の山の幸"
 },
 {
  "itemId": "accessory_ehime_38402_08",
  "name": "絵付け職人の筆",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38402_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "砥部町陶芸創作館：呉須で描いた絵は焼くと砥部焼らしい青色になる"
 },
 {
  "itemId": "accessory_ehime_38386_01",
  "name": "天空の草原マント",
  "category": "accessory",
  "rarity": "SSR",
  "spotId": "ehime_38386_01",
  "spotTier": "large",
  "backLayer": true,
  "description": "四国カルスト：標高約1,400mの草原から石鎚山など四国山地を一望"
 },
 {
  "itemId": "top_ehime_38386_05",
  "name": "高原の画家衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38386_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "町立久万美術館：敷地に山草園があり、建物も見どころの一つ"
 },
 {
  "itemId": "accessory_ehime_38386_06",
  "name": "高原野菜のリュック",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38386_06",
  "spotTier": "medium",
  "backLayer": true,
  "description": "道の駅 天空の郷さんさん：観光協会のブランド「四国高原ミヤゲニ堂」の商品を扱う"
 },
 {
  "itemId": "head_ehime_38386_11",
  "name": "山岳博士の帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38386_11",
  "spotTier": "medium",
  "backLayer": false,
  "description": "面河山岳博物館：そばに「猿飛佐助発祥の地記念碑」がある"
 },
 {
  "itemId": "accessory_ehime_38386_12",
  "name": "縄文の女神石ペンダント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38386_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "国指定史跡 上黒岩岩陰遺跡：日本で初めて出土した信仰の対象とされる「女神石」"
 },
 {
  "itemId": "top_ehime_38422_01",
  "name": "和ろうそくの旅人着物",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38422_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "八日市・護国の町並み：江戸後期〜明治に木蝋（和ろうそくの原料）の生産で栄えた町"
 },
 {
  "itemId": "accessory_ehime_38422_02",
  "name": "和ろうそくのランタン",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38422_02",
  "spotTier": "medium",
  "backLayer": false,
  "description": "木蠟資料館上芳我邸：内子は木蝋（ハゼの実から採る蝋）の一大産地だった"
 },
 {
  "itemId": "top_ehime_38422_03",
  "name": "昔ながらの商人服",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38422_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "商いと暮らし博物館：大正期の薬商の店先を人形の丁稚が再現"
 },
 {
  "itemId": "accessory_ehime_38422_04",
  "name": "フルーツバスケット",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38422_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 内子フレッシュパークからり：桃・梨・ぶどう・栗・柿など内子の果物と、柑橘じゃばら"
 },
 {
  "itemId": "accessory_ehime_38422_08",
  "name": "涅槃仏の安らぎ数珠",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38422_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "高昌寺：永平寺に似た伽藍配置から「伊予のミニ永平寺」と呼ばれる"
 },
 {
  "itemId": "accessory_ehime_38422_09",
  "name": "大凧合戦のけんか凧",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38422_09",
  "spotTier": "medium",
  "backLayer": false,
  "description": "五十崎凧博物館：五十崎地区に伝わる5月の大凧合戦"
 },
 {
  "itemId": "accessory_ehime_38422_10",
  "name": "小田の木工リュック",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38422_10",
  "spotTier": "medium",
  "backLayer": true,
  "description": "道の駅 小田の郷せせらぎ：小田川沿いの山里と、町産材の木工品"
 },
 {
  "itemId": "accessory_ehime_38442_02",
  "name": "海のきらめきペンダント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38442_02",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 伊方きらら館：宇和海と瀬戸内海の二つの海、伊方の柑橘と地酒「伊方杜氏」"
 },
 {
  "itemId": "accessory_ehime_38442_04",
  "name": "風車の冒険マント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38442_04",
  "spotTier": "medium",
  "backLayer": true,
  "description": "せと風の丘パーク：風の強い半島の尾根に並ぶ風力発電の風車群"
 },
 {
  "itemId": "head_ehime_38442_07",
  "name": "しらすの漁師ハチマキ",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38442_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "佐田岬はなはな：宇和海で獲れるしらすと、半島の文化である石垣"
 },
 {
  "itemId": "head_ehime_38488_01",
  "name": "鬼王の角兜",
  "category": "head",
  "rarity": "SR",
  "spotId": "ehime_38488_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "道の駅 広見森の三角ぼうし：全国の自治体で唯一「鬼」の字がつく町の鬼のまちづくり"
 },
 {
  "itemId": "top_ehime_38488_06",
  "name": "山寺の修行僧の法衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38488_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "奈良山等妙寺史跡公園：僧に戒師の資格を与えられた南国唯一の寺だった"
 },
 {
  "itemId": "pet_ehime_38484_03",
  "name": "カワウソのペット",
  "category": "pet",
  "rarity": "R",
  "spotId": "ehime_38484_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四万十川学習センター おさかな館：四万十川の上流から河口までの生き物と、館のカワウソ舎"
 },
 {
  "itemId": "top_ehime_38484_04",
  "name": "森の温泉浴衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38484_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "森の国ぽっぽ温泉：駅舎の中の温泉と、間伐材の薪で沸かす湯"
 },
 {
  "itemId": "accessory_ehime_38484_06",
  "name": "俳人の句帳と筆",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38484_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "芝不器男記念館：17基の句碑を巡る「俳句の小径」と旧松丸街道の町並み"
 },
 {
  "itemId": "head_ehime_38506_05",
  "name": "愛南ゴールドの帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38506_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅みしょうMIC：愛南ゴールド（河内晩柑）など愛南町の柑橘と海産物"
 },
 {
  "itemId": "top_ehime_38506_07",
  "name": "南予の巡礼衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38506_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四国霊場第40番札所 観自在寺：土佐から伊予に入って最初の札所と、門前町の家並み"
 },
 {
  "itemId": "accessory_ehime_38506_10",
  "name": "潮湯の湯けむりタオル",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38506_10",
  "spotTier": "medium",
  "backLayer": false,
  "description": "ゆらり内海：宇和海の海水の潮湯と、ヒオウギ貝の工芸品"
 },
 {
  "itemId": "head_ehime_38506_12",
  "name": "大森山の桜の髪飾り",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38506_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "南レク城辺公園：大森山桜園の桜"
 },
 {
  "itemId": "top_ehime_38203_01",
  "name": "藤の花の豪華着物",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38203_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "天赦園：伊達家の家紋の竹と、祖先の藤原氏にちなむ藤が多く植えられている"
 },
 {
  "itemId": "head_ehime_38203_02",
  "name": "闘牛の角ヘルメット",
  "category": "head",
  "rarity": "SR",
  "spotId": "ehime_38203_02",
  "spotTier": "large",
  "backLayer": false,
  "description": "宇和島市営闘牛場：闘牛は宇和島地方に伝わる独特の民俗文化"
 },
 {
  "itemId": "top_ehime_38203_04",
  "name": "和霊の祭り衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38203_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "和霊神社：7月23・24日の和霊大祭は四国の有名な夏祭りの一つ"
 },
 {
  "itemId": "accessory_ehime_38203_05",
  "name": "真珠のネックレス",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38203_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "きさいや広場：宇和海の鮮魚や柑橘、じゃこ天など宇和島の特産品が集まる"
 },
 {
  "itemId": "top_ehime_38203_07",
  "name": "癒やしの温泉浴衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38203_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 津島熱田温泉：熱田温泉の温浴施設を核に整備された津島地域の道の駅"
 },
 {
  "itemId": "top_ozu_castle",
  "name": "大洲城主の甲冑",
  "category": "top",
  "rarity": "SR",
  "spotId": "ozu_castle",
  "spotTier": "large",
  "backLayer": false,
  "description": "大洲城：本格的な甲冑を着て戦国武将になる「武将なりきり体験」がある"
 },
 {
  "itemId": "top_ehime_38207_01",
  "name": "臥龍の優雅な着物",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38207_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "臥龍山荘：木蝋貿易で財を成した豪商の別荘。名は大洲藩3代藩主が命名と伝わる"
 },
 {
  "itemId": "shoes_ehime_38207_06",
  "name": "清流の旅人靴",
  "category": "shoes",
  "rarity": "R",
  "spotId": "ehime_38207_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "大洲市道の駅「清流の里ひじかわ」：愛媛県最大の一級河川・肱川が流れる肱川町の交流拠点"
 },
 {
  "itemId": "top_ehime_38207_08",
  "name": "禅の旅人衣装",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38207_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "如法寺：冨士山の中腹にあり、盤珪禅師ゆかりの禅寺で座禅体験ができる"
 },
 {
  "itemId": "top_ehime_38204_01",
  "name": "みかん港の船長衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38204_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "道の駅 八幡浜みなっと：港の対岸に「耕して天まで至る」みかんの段々畑が広がる"
 },
 {
  "itemId": "shoes_ehime_38204_06",
  "name": "ウォーキングシューズ",
  "category": "shoes",
  "rarity": "R",
  "spotId": "ehime_38204_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "八幡浜市民スポーツパーク：八幡浜出身の二宮忠八の玉虫型飛行器を模した大型遊具がある"
 },
 {
  "itemId": "top_ehime_38214_02",
  "name": "愛媛歴史探検家の衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38214_02",
  "spotTier": "large",
  "backLayer": false,
  "description": "愛媛県歴史文化博物館：卯之町の町並みや開明学校と同じ宇和町卯之町にある県立博物館"
 },
 {
  "itemId": "top_ehime_38214_03",
  "name": "明治時代の学生服",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38214_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "開明学校：袴姿の先生から明治の授業を受ける体験（要予約）がある"
 },
 {
  "itemId": "head_ehime_38214_04",
  "name": "黄金のお米帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38214_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "宇和米博物館：開明学校の後身にあたる小学校の木造校舎を活用している"
 },
 {
  "itemId": "accessory_ehime_38214_06",
  "name": "特産品のかごバッグ",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38214_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 どんぶり館：海から標高1,400mの高原まで広がる西予市の土産が一か所にそろう"
 },
 {
  "itemId": "top_ehime_38203_10",
  "name": "吉田藩の商家の前掛け",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38203_10",
  "spotTier": "medium",
  "backLayer": false,
  "description": "吉田ふれあい国安の郷：宇和島藩から3万石を分けて成立した吉田藩の陣屋町の面影"
 },
 {
  "itemId": "head_ehime_38203_11",
  "name": "お稲荷さんの遍路笠",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38203_11",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四国八十八ヶ所霊場 第41番 龍光寺：稲束を背負った老人を稲荷の化身とした伝承が残る米どころの札所"
 },
 {
  "itemId": "top_ehime_38203_12",
  "name": "遍路の白衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38203_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四国八十八ヶ所霊場 第42番 仏木寺：家畜堂があり「牛の大日さま」と呼ばれる"
 },
 {
  "itemId": "head_ehime_38207_09",
  "name": "明治の銀行家ハット",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38207_09",
  "spotTier": "medium",
  "backLayer": false,
  "description": "おおず赤煉瓦館：和瓦の屋根に「商」の字の鬼瓦をのせた和洋折衷の建物"
 },
 {
  "itemId": "accessory_ehime_38207_10",
  "name": "霧の旅人マント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38207_10",
  "spotTier": "medium",
  "backLayer": true,
  "description": "肱川あらし展望公園：冷気と霧が肱川から海へ吹き出す珍しい現象「肱川あらし」の展望地"
 },
 {
  "itemId": "head_ehime_38207_12",
  "name": "風車のつば広帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38207_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "大洲市立肱川風の博物館・歌麿館：「風のまち」肱川町で『心に風を』を掲げて始まった風おこし運動の拠点"
 },
 {
  "itemId": "head_ehime_38214_10",
  "name": "ジオ探検ヘルメット",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38214_10",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四国西予ジオミュージアム：海抜0mから標高約1,400mまで広がる西予市全体がジオパーク"
 },
 {
  "itemId": "accessory_ehime_38214_11",
  "name": "遍路の金剛杖",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38214_11",
  "spotTier": "medium",
  "backLayer": false,
  "description": "源光山 円手院 明石寺：卯之町はこの寺の門前町としても栄えた"
 },
 {
  "itemId": "head_ehime_38214_12",
  "name": "かまぼこ板の画家ベレー帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38214_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "西予市立美術館「ギャラリーしろかわ」：かまぼこ板に描いた絵の全国展覧会を毎年開いている"
 },
 {
  "itemId": "accessory_ehime_38202_02",
  "name": "蒼海の冒険マント",
  "category": "accessory",
  "rarity": "SSR",
  "spotId": "ehime_38202_02",
  "spotTier": "large",
  "backLayer": true,
  "description": "来島海峡大橋：日本三大急潮の来島海峡に架かる世界初の三連吊橋"
 },
 {
  "itemId": "top_ehime_38202_03",
  "name": "ふわふわタオル衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38202_03",
  "spotTier": "large",
  "backLayer": false,
  "description": "タオル美術館：タオルの製造工程とタオルを使ったアートを展示"
 },
 {
  "itemId": "accessory_ehime_38202_04",
  "name": "海神の御守り",
  "category": "accessory",
  "rarity": "SR",
  "spotId": "ehime_38202_04",
  "spotTier": "large",
  "backLayer": false,
  "description": "大山祇神社：河野氏や来島村上氏など水軍の武将も信仰した大三島の古社"
 },
 {
  "itemId": "head_ehime_38202_06",
  "name": "薔薇の花冠",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38202_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "よしうみバラ公園：皇妃ジョセフィーヌゆかりのオールドローズが咲く公園"
 },
 {
  "itemId": "head_ehime_38202_07",
  "name": "村上海賊の帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38202_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "今治市村上海賊ミュージアム：戦国時代に「海の大名」と呼ばれた村上海賊の歴史"
 },
 {
  "itemId": "head_itoyama_park",
  "name": "海峡の旅人帽",
  "category": "head",
  "rarity": "R",
  "spotId": "itoyama_park",
  "spotTier": "medium",
  "backLayer": false,
  "description": "糸山公園・来島海峡展望館：来島村上氏の拠点だった来島を望む展望地"
 },
 {
  "itemId": "shoes_ehime_38202_08",
  "name": "伯方のビーチサンダル",
  "category": "shoes",
  "rarity": "R",
  "spotId": "ehime_38202_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "伯方ビーチ：伯方・大島大橋のたもとにあり、夕日に照る橋が美しい浜"
 },
 {
  "itemId": "head_ehime_38202_10",
  "name": "多々羅サイクルヘルメット",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38202_10",
  "spotTier": "medium",
  "backLayer": false,
  "description": "道の駅 多々羅しまなみ公園：建設当時世界一の斜張橋・多々羅大橋のたもと"
 },
 {
  "itemId": "head_ehime_38202_11",
  "name": "海辺の麦わら帽子",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38202_11",
  "spotTier": "medium",
  "backLayer": false,
  "description": "大角海浜公園：愛媛県最北端の海浜公園"
 },
 {
  "itemId": "top_ehime_38202_12",
  "name": "渓谷の温泉浴衣",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38202_12",
  "spotTier": "medium",
  "backLayer": false,
  "description": "鈍川温泉：今治藩の湯治場として栄えた渓谷の温泉"
 },
 {
  "itemId": "head_ehime_38202_13",
  "name": "芸術家のベレー帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38202_13",
  "spotTier": "medium",
  "backLayer": false,
  "description": "今治市玉川近代美術館：郷土出身者が寄贈した「心温まる名画の美術館」"
 },
 {
  "itemId": "accessory_ehime_38202_14",
  "name": "建築家のスケッチ帳",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38202_14",
  "spotTier": "medium",
  "backLayer": false,
  "description": "今治市伊東豊雄建築ミュージアム：建物そのものが伊東豊雄氏の建築作品"
 },
 {
  "itemId": "accessory_ehime_38202_15",
  "name": "日本画の絵筆",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38202_15",
  "spotTier": "medium",
  "backLayer": false,
  "description": "今治市大三島美術館を訪れた記念の品。"
 },
 {
  "itemId": "accessory_ehime_38202_16",
  "name": "野間馬の蹄鉄チャーム",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38202_16",
  "spotTier": "medium",
  "backLayer": false,
  "description": "野間馬ハイランド：日本最小の在来馬「野間馬」の里"
 },
 {
  "itemId": "accessory_ehime_38202_17",
  "name": "見張り台の遠眼鏡",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38202_17",
  "spotTier": "medium",
  "backLayer": false,
  "description": "カレイ山展望公園：村上水軍の砦を思わせる展望台から能島城跡を望む"
 },
 {
  "itemId": "top_ehime_38356_08",
  "name": "島本陣の裃",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38356_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "上島町岩城郷土館：伊予松山藩の島本陣が置かれた豪商の屋敷"
 },
 {
  "itemId": "top_maintopia_besshi",
  "name": "銅山探検家の衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "maintopia_besshi",
  "spotTier": "large",
  "backLayer": false,
  "description": "マイントピア別子 端出場ゾーン：1691年開坑、住友が283年間経営した別子銅山の跡地"
 },
 {
  "itemId": "accessory_ehime_38205_01",
  "name": "天空の鉱山マント",
  "category": "accessory",
  "rarity": "SR",
  "spotId": "ehime_38205_01",
  "spotTier": "large",
  "backLayer": true,
  "description": "マイントピア別子 東平ゾーン：四国八十八景に選ばれた、山中に残る銅山の町の石造り遺構"
 },
 {
  "itemId": "accessory_ehime_38205_02",
  "name": "あかがねのブローチ",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38205_02",
  "spotTier": "medium",
  "backLayer": false,
  "description": "あかがねミュージアム：「あかがね」は銅の別名。市の礎となった別子銅山にちなむ"
 },
 {
  "itemId": "top_ehime_38205_03",
  "name": "桜色の旅人服",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38205_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "滝の宮公園：戦国時代に金子元宅の居城があり、秀吉の四国攻めの古戦場"
 },
 {
  "itemId": "top_ehime_38205_04",
  "name": "元気なスポーツウェア",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38205_04",
  "spotTier": "medium",
  "backLayer": false,
  "description": "山根公園：昭和初期に住友社員の奉仕作業で造られた石積み観覧席（登録有形文化財）"
 },
 {
  "itemId": "head_ehime_38205_05",
  "name": "明治の紳士帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38205_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "新居浜市広瀬歴史記念館：別子銅山を近代化した広瀬宰平の旧邸（国指定重要文化財）"
 },
 {
  "itemId": "accessory_ehime_38205_06",
  "name": "銅鉱石のペンダント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38205_06",
  "spotTier": "medium",
  "backLayer": false,
  "description": "別子銅山記念館：屋根一面のサツキが5月に咲く。開坑許可の5月9日にちなむ"
 },
 {
  "itemId": "head_ehime_38205_07",
  "name": "マリンキャップ",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38205_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "マリンパーク新居浜：瀬戸内海の燧灘に面した四国最大級のマリーナ"
 },
 {
  "itemId": "accessory_ehime_38205_08",
  "name": "静寂の数珠飾り",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38205_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "佛國山 瑞應寺：樹齢千年とされる大銀杏（県指定天然記念物）"
 },
 {
  "itemId": "head_ehime_38205_09",
  "name": "星空プラネタリウムのゴーグル",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38205_09",
  "spotTier": "medium",
  "backLayer": false,
  "description": "愛媛県総合科学博物館：直径30mドームの世界最大級プラネタリウム"
 },
 {
  "itemId": "top_ehime_38206_01",
  "name": "石鎚の山岳冒険衣装",
  "category": "top",
  "rarity": "SSR",
  "spotId": "ehime_38206_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "石鎚山：西日本最高峰1,982m、古くから山岳信仰の霊峰"
 },
 {
  "itemId": "accessory_ehime_38206_02",
  "name": "石鎚の神聖な御守り",
  "category": "accessory",
  "rarity": "SR",
  "spotId": "ehime_38206_02",
  "spotTier": "large",
  "backLayer": false,
  "description": "石鎚神社：霊峰石鎚山を御神体とし、お山開き大祭で知られる"
 },
 {
  "itemId": "top_ehime_38206_03",
  "name": "鉄道運転士の制服",
  "category": "top",
  "rarity": "R",
  "spotId": "ehime_38206_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "鉄道歴史パーク in SAIJO：新幹線生みの親・十河信二ゆかりの地"
 },
 {
  "itemId": "accessory_ehime_38206_05",
  "name": "古代の勾玉",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38206_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "西条市考古歴史館：八堂山遺跡（市指定史跡）と輝安鉱で知られる市之川鉱山"
 },
 {
  "itemId": "top_ehime_38213_01",
  "name": "霧の森の抹茶衣装",
  "category": "top",
  "rarity": "SR",
  "spotId": "ehime_38213_01",
  "spotTier": "large",
  "backLayer": false,
  "description": "道の駅 霧の森：新宮のお茶と、ここだけで作られる霧の森大福"
 },
 {
  "itemId": "accessory_ehime_38213_02",
  "name": "高原の花畑マント",
  "category": "accessory",
  "rarity": "SR",
  "spotId": "ehime_38213_02",
  "spotTier": "large",
  "backLayer": true,
  "description": "翠波高原：アメリカから里帰りしたワシントン桜の園がある花の高原"
 },
 {
  "itemId": "accessory_ehime_38213_03",
  "name": "和紙の扇子",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38213_03",
  "spotTier": "medium",
  "backLayer": false,
  "description": "四国中央市紙のまち資料館：紙関連の製造品出荷額で日本一を続ける紙のまち"
 },
 {
  "itemId": "head_ehime_38213_05",
  "name": "湖畔の冒険帽",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38213_05",
  "spotTier": "medium",
  "backLayer": false,
  "description": "金砂湖：宇摩平野の水不足を救い、製紙業の発展を支えたダム湖"
 },
 {
  "itemId": "accessory_ehime_38213_06",
  "name": "渓谷の緑マント",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38213_06",
  "spotTier": "medium",
  "backLayer": true,
  "description": "富郷渓谷：山水画のような高さ60mの岩壁「戻ケ嶽」"
 },
 {
  "itemId": "head_ehime_38213_07",
  "name": "春色の花冠",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38213_07",
  "spotTier": "medium",
  "backLayer": false,
  "description": "三島公園：四国高速道路発祥之地の記念塔と製紙工場群の眺め"
 },
 {
  "itemId": "accessory_ehime_38213_08",
  "name": "夜景の星空ブローチ",
  "category": "accessory",
  "rarity": "R",
  "spotId": "ehime_38213_08",
  "spotTier": "medium",
  "backLayer": false,
  "description": "具定展望台：日本一の製紙工場地帯の灯りが広がる日本夜景遺産"
 },
 {
  "itemId": "head_ehime_38213_09",
  "name": "遍路の山桜笠",
  "category": "head",
  "rarity": "R",
  "spotId": "ehime_38213_09",
  "spotTier": "medium",
  "backLayer": false,
  "description": "由霊山 三角寺：小林一茶が句を詠んだ樹齢300〜400年の山桜"
 }
]
