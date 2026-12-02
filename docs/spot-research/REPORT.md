# 中・大スポット候補の調査結果

作成：2026-12-02T05:15:03.458Z（`node frontend/scripts/spots/build-major-spots.mjs` で作り直せる）

- **ready**：公式の情報源で確認でき、OSM で安全なチェックイン地点の候補が見つかったもの。`009_major_spots_data.sql` に入る
- **hold**：保留。理由の欄を解決したら ready になる
- **excluded**：閉館・長期休館などで、いまは登録しない
- 座標はすべて OpenStreetMap の地物から写したもの（© OpenStreetMap contributors）。建物や区域の中心のことが多く、**入口前の正確な位置は現地確認が必要**

## 市町ごとの件数

| 地方 | 市町 | 大 ready | 中 ready | hold | excluded | 合計 |
|---|---|---:|---:|---:|---:|---:|
| 中予 | 松山市 | 5 | 15 | 4 | 0 | 24 |
| 東予 | 今治市 | 4 | 12 | 3 | 0 | 19 |
| 南予 | 宇和島市 | 3 | 6 | 5 | 0 | 14 |
| 南予 | 八幡浜市 | 1 | 1 | 7 | 0 | 9 |
| 東予 | 新居浜市 | 2 | 8 | 2 | 0 | 12 |
| 東予 | 西条市 | 2 | 2 | 9 | 0 | 13 |
| 南予 | 大洲市 | 2 | 5 | 6 | 0 | 13 |
| 中予 | 伊予市 | 2 | 3 | 5 | 0 | 10 |
| 東予 | 四国中央市 | 2 | 6 | 3 | 0 | 11 |
| 南予 | 西予市 | 1 | 6 | 6 | 0 | 13 |
| 中予 | 東温市 | 0 | 2 | 8 | 0 | 10 |
| 東予 | 上島町 | 0 | 1 | 9 | 0 | 10 |
| 中予 | 久万高原町 | 1 | 4 | 8 | 0 | 13 |
| 中予 | 松前町 | 0 | 1 | 7 | 0 | 8 |
| 中予 | 砥部町 | 2 | 3 | 5 | 0 | 10 |
| 南予 | 内子町 | 1 | 6 | 3 | 1 | 11 |
| 南予 | 伊方町 | 0 | 3 | 6 | 0 | 9 |
| 南予 | 松野町 | 0 | 3 | 5 | 0 | 8 |
| 南予 | 鬼北町 | 1 | 1 | 6 | 0 | 8 |
| 南予 | 愛南町 | 0 | 4 | 7 | 1 | 12 |
| | **合計** | **29** | **92** | **114** | **2** | **237** |

## 松山市（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 石手寺 | `ishiteji` | verified | medium | 100 | 巡礼者の特別衣装（top・SR） |  |
| ready | 大 | 坊っちゃん列車 | `ehime_38201_02` | partially_verified | medium | 84 | 坊っちゃん列車の車掌服（top・SR） | 所在地か営業状況の一部が公式で未確認 / 道後温泉本館 と 168m のため、半径を 150m → 84m にした |
| ready | 大 | 道後温泉別館 飛鳥乃湯泉 | `ehime_38201_01` | verified | medium | 82 | 飛鳥の華やか羽織（top・SR） | 道後温泉本館から約160m。半径を小さくして重ならないようにする / 道後温泉本館 と 164m のため、半径を 150m → 82m にした |
| ready | 大 | 道後温泉本館 | `dogo_onsen_honkan` | verified | high | 100 | top_onsen_yukata（既存） |  |
| ready | 大 | 松山城 | `matsuyama_castle` | verified | high | 150 | head_castle_kabuto（既存） | 登録済みの地点は山頂の天守（半径150m）。調査ではふもとのロープウェイ東雲口駅を勧めている（proposedCheckin） |
| ready | 中 | 坂の上の雲ミュージアム | `ehime_38201_03` | verified | high | 59 | 明治の学生帽（head・R） | 萬翠荘 と 118m のため、半径を 100m → 59m にした |
| ready | 中 | 萬翠荘 | `bansuisou` | verified | medium | 80 | 洋館の貴族衣装（top・R） |  |
| ready | 中 | 松山市立子規記念博物館 | `shiki_museum` | verified | high | 80 | 俳人の着物（top・R） |  |
| ready | 中 | 道後公園 | `ehime_38201_04` | verified | high | 100 | 湯築城の武将兜（head・R） |  |
| ready | 中 | 松山総合公園 | `ehime_38201_07` | verified | medium | 100 | 展望台の騎士帽（head・R） |  |
| ready | 中 | 松山中央公園 | `ehime_38201_08` | verified | medium | 100 | アスリートウェア（top・R） |  |
| ready | 中 | 愛媛県美術館 | `ehime_38201_09` | verified | high | 100 | アーティストのベレー帽（head・R） |  |
| ready | 中 | 伊佐爾波神社 | `ehime_38201_10` | verified | medium | 70 | 朱色の神社衣装（top・R） | 松山市立子規記念博物館 と 140m のため、半径を 100m → 70m にした |
| ready | 中 | 松山東照宮 | `ehime_38201_11` | verified | medium | 100 | 金色の御守り（accessory・R） |  |
| ready | 中 | 梅津寺 | `ehime_38201_13` | partially_verified | medium | 100 | 海辺の思い出マント（accessory・R） | 所在地か営業状況の一部が公式で未確認 |
| ready | 中 | 鹿島 | `ehime_38201_15` | verified | high | 100 | 鹿の角カチューシャ（head・R） |  |
| ready | 中 | 松山観光港ターミナル | `ehime_38201_16` | verified | high | 100 | 瀬戸内の船長帽（head・R） |  |
| ready | 中 | 太山寺（追加候補） | `ehime_38201_17` | verified | medium | 100 | 国宝本堂の守り札（accessory・R） |  |
| ready | 中 | 子規堂（追加候補） | `ehime_38201_18` | verified | high | 100 | 子規の勉強机の文具（accessory・R） |  |
| ready | 中 | 道の駅 風早の郷 風和里（追加候補） | `ehime_38201_19` | verified | medium | 100 | 潮風の夕日スカーフ（accessory・R） |  |
| hold | 中 | 大街道商店街 | `ehime_38201_05` | verified | low | 100 | 街歩きのショルダーバッグ（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 松山銀天街商店街 | `ehime_38201_06` | verified | low | 100 | 銀色の旅人靴（shoes・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 円光寺 | `ehime_38201_12` | partially_verified | なし | 100 | 蓮の花アクセサリー（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 三津浜の町並み | `ehime_38201_14` | verified | なし | 100 | 港町の船乗り服（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 今治市（東予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 大山祇神社 | `ehime_38202_04` | verified | high | 51 | 海神の御守り（accessory・SR） | 今治市大三島美術館 と 103m のため、半径を 150m → 51m にした |
| ready | 大 | タオル美術館 | `ehime_38202_03` | verified | high | 150 | ふわふわタオル衣装（top・SR） |  |
| ready | 大 | 来島海峡大橋 | `ehime_38202_02` | verified | high | 150 | 蒼海の冒険マント（accessory・SSR） |  |
| ready | 大 | 今治城 | `imabari_castle` | verified | medium | 150 | head_pirate_hat（既存） |  |
| ready | 中 | よしうみバラ公園 | `ehime_38202_06` | verified | medium | 100 | 薔薇の花冠（head・R） |  |
| ready | 中 | 今治市村上海賊ミュージアム | `ehime_38202_07` | verified | high | 100 | 村上海賊の帽子（head・R） |  |
| ready | 中 | 糸山公園・来島海峡展望館 | `itoyama_park` | verified | low | 150 | 海峡の旅人帽（head・R） |  |
| ready | 中 | 伯方ビーチ | `ehime_38202_08` | verified | medium | 100 | 伯方のビーチサンダル（shoes・R） |  |
| ready | 中 | 道の駅 多々羅しまなみ公園 | `ehime_38202_10` | verified | medium | 100 | 多々羅サイクルヘルメット（head・R） |  |
| ready | 中 | 大角海浜公園 | `ehime_38202_11` | partially_verified | medium | 100 | 海辺の麦わら帽子（head・R） | 所在地か営業状況の一部が公式で未確認 |
| ready | 中 | 鈍川温泉 | `ehime_38202_12` | verified | medium | 100 | 渓谷の温泉浴衣（top・R） |  |
| ready | 中 | 今治市玉川近代美術館 | `ehime_38202_13` | verified | high | 100 | 芸術家のベレー帽（head・R） |  |
| ready | 中 | 今治市伊東豊雄建築ミュージアム（追加候補） | `ehime_38202_14` | verified | high | 100 | 建築家のスケッチ帳（accessory・R） |  |
| ready | 中 | 今治市大三島美術館（追加候補） | `ehime_38202_15` | verified | high | 51 | 日本画の絵筆（accessory・R） | 大山祇神社 と 103m のため、半径を 100m → 51m にした |
| ready | 中 | 野間馬ハイランド（追加候補） | `ehime_38202_16` | verified | medium | 100 | 野間馬の蹄鉄チャーム（accessory・R） |  |
| ready | 中 | カレイ山展望公園（追加候補） | `ehime_38202_17` | verified | medium | 100 | 見張り台の遠眼鏡（accessory・R） |  |
| hold | 大 | 亀老山展望公園 | `ehime_38202_05` | verified | なし | 150 | 天空の展望マント（accessory・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 大 | 瀬戸内しまなみ海道 | `ehime_38202_01` | verified | low | 150 | 瀬戸内サイクリングウェア（top・SR） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 開山公園 | `ehime_38202_09` | verified | なし | 100 | 桜のヘアアクセサリー（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 宇和島市（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 宇和島市営闘牛場 | `ehime_38203_02` | verified | medium | 150 | 闘牛の角ヘルメット（head・SR） |  |
| ready | 大 | 天赦園 | `ehime_38203_01` | verified | medium | 150 | 藤の花の豪華着物（top・SR） |  |
| ready | 大 | 宇和島城 | `uwajima_castle` | verified | high | 150 | top_samurai_armor（既存） |  |
| ready | 中 | 和霊神社 | `ehime_38203_04` | verified | medium | 100 | 和霊の祭り衣装（top・R） |  |
| ready | 中 | きさいや広場 | `ehime_38203_05` | verified | high | 100 | 真珠のネックレス（accessory・R） |  |
| ready | 中 | 道の駅 津島熱田温泉 | `ehime_38203_07` | verified | medium | 100 | 癒やしの温泉浴衣（top・R） |  |
| ready | 中 | 吉田ふれあい国安の郷（追加候補） | `ehime_38203_10` | verified | medium | 100 | 吉田藩の商家の前掛け（top・R） |  |
| ready | 中 | 四国八十八ヶ所霊場 第41番 龍光寺（追加候補） | `ehime_38203_11` | verified | medium | 100 | お稲荷さんの遍路笠（head・R） |  |
| ready | 中 | 四国八十八ヶ所霊場 第42番 仏木寺（追加候補） | `ehime_38203_12` | verified | high | 100 | 遍路の白衣（top・R） |  |
| hold | 大 | 遊子水荷浦の段畑 | `ehime_38203_03` | verified | なし | 150 | 段畑の農園冒険衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 日本庭園 南楽園 | `ehime_38203_06` | verified | なし | 100 | 日本庭園の花かんざし（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 九島 | `ehime_38203_08` | verified | なし | 100 | 島旅のマリンウェア（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 宇和島市立伊達博物館 | `ehime_38203_09` | verified | medium | 100 | 伊達家風の羽織（top・R） | 2027年3月29日から約1年休館（改築）。休館中は is_active を false にする / 天赦園 と 72m しか離れていない（チェックインの範囲が重なる） |
| hold | 中 | 薬師谷渓谷（追加候補） | `ehime_38203_13` | verified | なし | 100 | 渓谷のそうめん流し法被（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 八幡浜市（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 道の駅 八幡浜みなっと | `ehime_38204_01` | verified | high | 150 | みかん港の船長衣装（top・SR） |  |
| ready | 中 | 八幡浜市民スポーツパーク | `ehime_38204_06` | verified | medium | 100 | ウォーキングシューズ（shoes・R） |  |
| hold | 中 | 八幡浜港 | `ehime_38204_02` | partially_verified | medium | 100 | 港町の船乗り帽（head・R） | 道の駅 八幡浜みなっと（大）と同じ場所。みなっとにまとめる |
| hold | 中 | 自然休養林 諏訪崎 | `ehime_38204_03` | verified | なし | 100 | 岬の探検マント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 明治の町並み | `ehime_38204_04` | verified | なし | 100 | レトロな紳士服（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 愛宕山公園 | `ehime_38204_05` | partially_verified | なし | 100 | 展望ピクニック帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 平家谷（追加候補） | `ehime_38204_07` | partially_verified | なし | 100 | 平家落人の鎧（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 大島（追加候補） | `ehime_38204_08` | partially_verified | なし | 100 | 島の漁師ベスト（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | おさかな牧場「シーロード八幡浜」（追加候補） | `ehime_38204_09` | verified | なし | 100 | 釣り人のキャップ（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 新居浜市（東予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | マイントピア別子 東平ゾーン | `ehime_38205_01` | verified | medium | 150 | 天空の鉱山マント（accessory・SR） |  |
| ready | 大 | マイントピア別子 端出場ゾーン | `maintopia_besshi` | verified | medium | 150 | 銅山探検家の衣装（top・SR） |  |
| ready | 中 | あかがねミュージアム | `ehime_38205_02` | verified | high | 100 | あかがねのブローチ（accessory・R） |  |
| ready | 中 | 滝の宮公園 | `ehime_38205_03` | partially_verified | medium | 100 | 桜色の旅人服（top・R） | 所在地か営業状況の一部が公式で未確認 |
| ready | 中 | 山根公園 | `ehime_38205_04` | verified | medium | 100 | 元気なスポーツウェア（top・R） |  |
| ready | 中 | 新居浜市広瀬歴史記念館 | `ehime_38205_05` | verified | high | 100 | 明治の紳士帽（head・R） |  |
| ready | 中 | 別子銅山記念館 | `ehime_38205_06` | verified | high | 100 | 銅鉱石のペンダント（accessory・R） |  |
| ready | 中 | マリンパーク新居浜 | `ehime_38205_07` | verified | medium | 100 | マリンキャップ（head・R） |  |
| ready | 中 | 佛國山 瑞應寺 | `ehime_38205_08` | verified | medium | 100 | 静寂の数珠飾り（accessory・R） |  |
| ready | 中 | 愛媛県総合科学博物館（追加候補） | `ehime_38205_09` | verified | medium | 100 | 星空プラネタリウムのゴーグル（head・R） |  |
| hold | 中 | 森林公園ゆらぎの森（追加候補） | `ehime_38205_10` | verified | medium | 100 | ― | 限定アイテムの案がない |
| hold | 中 | 日暮別邸記念館（追加候補） | `ehime_38205_11` | verified | high | 100 | ― | 限定アイテムの案がない |

## 西条市（東予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 石鎚神社 | `ehime_38206_02` | verified | medium | 150 | 石鎚の神聖な御守り（accessory・SR） |  |
| ready | 大 | 石鎚山 | `ehime_38206_01` | verified | high | 150 | 石鎚の山岳冒険衣装（top・SSR） |  |
| ready | 中 | 鉄道歴史パーク in SAIJO | `ehime_38206_03` | verified | high | 100 | 鉄道運転士の制服（top・R） |  |
| ready | 中 | 西条市考古歴史館 | `ehime_38206_05` | verified | high | 100 | 古代の勾玉（accessory・R） |  |
| hold | 中 | うちぬき | `ehime_38206_04` | partially_verified | なし | 100 | 名水のペンダント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 石鎚ふれあいの里 | `ehime_38206_06` | verified | なし | 100 | 森の探検家帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 加茂川 | `ehime_38206_07` | verified | なし | 100 | 清流の旅人服（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 休暇村瀬戸内東予 | `ehime_38206_08` | verified | high | 100 | 瀬戸内リゾート衣装（top・R） | 宿泊施設。宿泊者以外のチェックインの扱いを決めてから |
| hold | 中 | 道の駅 小松オアシス | `ehime_38206_09` | verified | medium | 100 | オアシスのリュック（accessory・R） | OSM の地物名（石鎚山ハイウェイオアシス）と名前が違い、同じ場所か要確認 |
| hold | 中 | 伊曽乃神社（追加候補） | `ehime_38206_10` | verified | なし | 100 | 西条まつりの法被（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 公益財団法人 愛媛民藝館（追加候補） | `ehime_38206_11` | verified | high | 100 | ― | 西条郷土博物館と 19m しか離れていない。郷土博物館にまとめる |
| hold | 中 | 西条郷土博物館（追加候補） | `ehime_38206_12` | verified | high | 100 | ― | 限定アイテムの案がない |
| hold | 中 | 本谷温泉（追加候補） | `ehime_38206_13` | partially_verified | high | 100 | ― | 所在地か営業状況の一部が公式で未確認 / 限定アイテムの案がない |

## 大洲市（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 臥龍山荘 | `ehime_38207_01` | verified | medium | 150 | 臥龍の優雅な着物（top・SR） |  |
| ready | 大 | 大洲城 | `ozu_castle` | verified | medium | 120 | 大洲城主の甲冑（top・SR） |  |
| ready | 中 | 大洲市道の駅「清流の里ひじかわ」 | `ehime_38207_06` | verified | medium | 100 | 清流の旅人靴（shoes・R） |  |
| ready | 中 | 如法寺 | `ehime_38207_08` | verified | medium | 100 | 禅の旅人衣装（top・R） |  |
| ready | 中 | おおず赤煉瓦館（追加候補） | `ehime_38207_09` | verified | high | 100 | 明治の銀行家ハット（head・R） |  |
| ready | 中 | 肱川あらし展望公園（追加候補） | `ehime_38207_10` | partially_verified | medium | 100 | 霧の旅人マント（accessory・R） | 所在地か営業状況の一部が公式で未確認 |
| ready | 中 | 大洲市立肱川風の博物館・歌麿館（追加候補） | `ehime_38207_12` | verified | high | 100 | 風車のつば広帽（head・R） |  |
| hold | 中 | ポコペン横丁 | `ehime_38207_02` | verified | high | 100 | 昭和レトロ衣装（top・R） | おおず赤煉瓦館 と 55m しか離れていない（チェックインの範囲が重なる） |
| hold | 中 | おはなはん通り | `ehime_38207_03` | verified | なし | 100 | レトロな街歩き帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 冨士山公園 | `ehime_38207_04` | verified | low | 100 | つつじの花冠（head・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 長浜大橋 | `ehime_38207_05` | verified | low | 100 | 赤橋の冒険マント（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 鹿野川湖 | `ehime_38207_07` | partially_verified | low | 100 | 湖の青いペンダント（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 盤泉荘（追加候補） | `ehime_38207_11` | verified | なし | 100 | 南洋貿易商のスーツ（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 伊予市（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | ふたみシーサイド公園 | `ehime_38210_01` | verified | medium | 150 | サンセットビーチ衣装（top・SR） |  |
| ready | 大 | JR下灘駅 | `shimonada_station` | verified | medium | 100 | accessory_sunset_mantle（既存） |  |
| ready | 中 | 谷上山公園 | `ehime_38210_03` | verified | medium | 100 | 山歩きの冒険靴（shoes・R） |  |
| ready | 中 | 道の駅なかやま | `ehime_38210_04` | verified | medium | 100 | 栗のポシェット（accessory・R） |  |
| ready | 中 | しおさい公園 | `ehime_38210_06` | verified | medium | 100 | 潮風のスポーツ服（top・R） |  |
| hold | 中 | 五色姫海浜公園 | `ehime_38210_02` | verified | なし | 100 | 五色の貝殻ネックレス（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | えひめ森林公園 | `ehime_38210_05` | verified | なし | 100 | 森のレンジャー帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 伊豫岡八幡神社（追加候補） | `ehime_38210_07` | verified | なし | 100 | 照葉の森のお守り（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | なかやまフラワーハウス（追加候補） | `ehime_38210_08` | verified | なし | 100 | 熱帯の花かんむり（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | ふたみ潮風ふれあい公園（追加候補） | `ehime_38210_09` | verified | なし | 100 | 潮風のキャンパーベスト（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 四国中央市（東予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 翠波高原 | `ehime_38213_02` | verified | medium | 150 | 高原の花畑マント（accessory・SR） |  |
| ready | 大 | 道の駅 霧の森 | `ehime_38213_01` | verified | medium | 150 | 霧の森の抹茶衣装（top・SR） |  |
| ready | 中 | 四国中央市紙のまち資料館 | `ehime_38213_03` | verified | high | 100 | 和紙の扇子（accessory・R） |  |
| ready | 中 | 金砂湖 | `ehime_38213_05` | verified | medium | 100 | 湖畔の冒険帽（head・R） |  |
| ready | 中 | 富郷渓谷 | `ehime_38213_06` | verified | medium | 100 | 渓谷の緑マント（accessory・R） |  |
| ready | 中 | 三島公園 | `ehime_38213_07` | verified | medium | 100 | 春色の花冠（head・R） |  |
| ready | 中 | 具定展望台 | `ehime_38213_08` | verified | medium | 100 | 夜景の星空ブローチ（accessory・R） |  |
| ready | 中 | 由霊山 三角寺（追加候補） | `ehime_38213_09` | verified | medium | 100 | 遍路の山桜笠（head・R） |  |
| hold | 中 | 川之江城 | `ehime_38213_04` | verified | なし | 100 | 川之江の武将兜（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 暁雨館（追加候補） | `ehime_38213_10` | verified | なし | 100 | ― | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 歴史考古博物館 ー高原ミュージアムー（追加候補） | `ehime_38213_11` | partially_verified | なし | 100 | ― | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 西予市（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 愛媛県歴史文化博物館 | `ehime_38214_02` | verified | high | 150 | 愛媛歴史探検家の衣装（top・SR） |  |
| ready | 中 | 開明学校 | `ehime_38214_03` | verified | high | 100 | 明治時代の学生服（top・R） |  |
| ready | 中 | 宇和米博物館 | `ehime_38214_04` | verified | high | 100 | 黄金のお米帽子（head・R） |  |
| ready | 中 | 道の駅 どんぶり館 | `ehime_38214_06` | verified | medium | 100 | 特産品のかごバッグ（accessory・R） |  |
| ready | 中 | 四国西予ジオミュージアム（追加候補） | `ehime_38214_10` | verified | high | 55 | ジオ探検ヘルメット（head・R） | 西予市立美術館「ギャラリーしろかわ」 と 110m のため、半径を 100m → 55m にした |
| ready | 中 | 源光山 円手院 明石寺（追加候補） | `ehime_38214_11` | verified | medium | 100 | 遍路の金剛杖（accessory・R） |  |
| ready | 中 | 西予市立美術館「ギャラリーしろかわ」（追加候補） | `ehime_38214_12` | verified | high | 55 | かまぼこ板の画家ベレー帽（head・R） | 四国西予ジオミュージアム と 110m のため、半径を 100m → 55m にした |
| hold | 大 | 四国カルスト 大野ヶ原（追加候補） | `ehime_38214_13` | partially_verified | なし | 150 | カルスト高原の牧場ハット（head・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 大 | 卯之町の町並み | `ehime_38214_01` | verified | なし | 150 | 歴史街道の旅人衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 野村ダム | `ehime_38214_05` | partially_verified | low | 100 | ダム探検家のリュック（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 宇和海狩浜の段畑と農漁村景観 | `ehime_38214_07` | verified | なし | 100 | みかん農園の麦わら帽子（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 三瓶湾 | `ehime_38214_08` | partially_verified | low | 100 | 湾岸のマリンジャケット（top・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 三滝渓谷自然公園 | `ehime_38214_09` | partially_verified | なし | 100 | 森のキャンプ帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 東温市（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 坊っちゃん劇場 | `ehime_38215_03` | verified | high | 100 | 舞台俳優の衣装（top・R） |  |
| ready | 中 | ふるさと交流館さくらの湯 | `ehime_38215_06` | verified | high | 100 | 桜模様の浴衣（top・R） |  |
| hold | 大 | 白猪の滝 | `ehime_38215_01` | verified | なし | 150 | 氷瀑のクリスタルマント（accessory・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 滑川渓谷 | `ehime_38215_02` | verified | なし | 100 | 渓谷探検家の衣装（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | レスパスシティ | `ehime_38215_04` | verified | low | 100 | お出かけ用リュック（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 東温市総合公園 | `ehime_38215_05` | verified | なし | 100 | ピクニック帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 上林森林公園 | `ehime_38215_07` | verified | なし | 100 | 森林探検家の靴（shoes・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 塩ヶ森ふるさと公園（追加候補） | `ehime_38215_08` | verified | なし | 100 | 展望台の夜景ランタン（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 高畠華宵大正ロマン館（追加候補） | `ehime_38215_09` | verified | なし | 100 | 大正ロマンの袴衣装（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 東温市立歴史民俗資料館（追加候補） | `ehime_38215_10` | verified | なし | 100 | 古墳探検家のバッジ（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 上島町（東予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 上島町岩城郷土館（追加候補） | `ehime_38356_08` | verified | high | 100 | 島本陣の裃（top・R） |  |
| hold | 大 | ゆめしま海道 | `ehime_38356_01` | verified | なし | 150 | 島巡りサイクリング衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 積善山 | `ehime_38356_02` | partially_verified | なし | 100 | 千本桜のマント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 弓削神社 | `ehime_38356_03` | partially_verified | なし | 100 | 島守りの御守り（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 松原海水浴場 | `ehime_38356_04` | verified | なし | 100 | 島のサンダル（shoes・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | せとうち交流館 | `ehime_38356_05` | verified | なし | 100 | 瀬戸内の旅人バッグ（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 生名橋 | `ehime_38356_06` | verified | なし | 100 | 島つなぎのヘルメット（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 岩城橋 | `ehime_38356_07` | verified | なし | 100 | レモンカラーの帽子（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 三秀園（追加候補） | `ehime_38356_09` | verified | なし | 100 | 巨石メンヒルのお守り石（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | サウンド波間田（追加候補） | `ehime_38356_10` | partially_verified | なし | 100 | 夕陽の海辺パーカー（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 久万高原町（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 四国カルスト | `ehime_38386_01` | verified | medium | 150 | 天空の草原マント（accessory・SSR） |  |
| ready | 中 | 町立久万美術館 | `ehime_38386_05` | verified | high | 100 | 高原の画家衣装（top・R） |  |
| ready | 中 | 道の駅 天空の郷さんさん | `ehime_38386_06` | verified | medium | 100 | 高原野菜のリュック（accessory・R） |  |
| ready | 中 | 面河山岳博物館（追加候補） | `ehime_38386_11` | verified | high | 100 | 山岳博士の帽子（head・R） |  |
| ready | 中 | 国指定史跡 上黒岩岩陰遺跡（追加候補） | `ehime_38386_12` | verified | high | 100 | 縄文の女神石ペンダント（accessory・R） |  |
| hold | 大 | 石鎚山（追加候補） | `ehime_38386_13` | verified | なし | 150 | 霊峰の山伏衣装（top・SSR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 大 | 四国霊場第45番札所 海岸山 岩屋寺 | `ehime_38386_03` | verified | なし | 150 | 山岳巡礼者の衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 大 | 面河渓 | `ehime_38386_02` | verified | low | 150 | エメラルド渓谷衣装（top・SR） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 久万高原天体観測館 | `ehime_38386_04` | verified | なし | 100 | 星空の魔法使い帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | ふるさと旅行村 | `ehime_38386_07` | verified | low | 100 | キャンプ冒険服（top・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 国指定名勝 古岩屋 | `ehime_38386_08` | verified | low | 100 | 岩山の探検家帽（head・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 四国霊場第44番札所 大寶寺 | `ehime_38386_09` | verified | なし | 100 | 森の巡礼帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 姫鶴平 | `ehime_38386_10` | verified | medium | 100 | 草原の花冠（head・R） | 四国カルスト（大）と同じチェックイン地点（姫鶴平キャンプ場）。四国カルストにまとめる |

## 松前町（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 松前公園 | `ehime_38401_02` | verified | medium | 100 | 休日のカジュアル衣装（top・R） |  |
| hold | 中 | エミフルMASAKI | `ehime_38401_01` | verified | medium | 100 | おしゃれショッピングバッグ（accessory・R） | 民間の商業施設。チェックイン地点（エミパーク）が公共の広場か確認し、施設側の了解を得てから登録する |
| hold | 中 | ひょこたん池公園 | `ehime_38401_03` | verified | なし | 100 | 水辺のカエル帽子（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 塩屋海岸 | `ehime_38401_04` | partially_verified | low | 100 | 潮風の麦わら帽子（head・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 義農神社 | `ehime_38401_05` | partially_verified | medium | 100 | 黄金の稲穂アクセサリー（accessory・R） | 隣の義農公園が工事中（令和9年2月まで）。神社の参拝可否も未確認 |
| hold | 中 | 松前城跡（追加候補） | `ehime_38401_06` | partially_verified | なし | 100 | 城主の陣羽織（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 伊予神社（追加候補） | `ehime_38401_07` | partially_verified | なし | 100 | 国魂の勾玉ペンダント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 松前町国体記念ホッケー公園（追加候補） | `ehime_38401_08` | verified | なし | 100 | ホッケー選手のヘッドバンド（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 砥部町（中予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | えひめこどもの城 | `ehime_38402_02` | verified | medium | 150 | 夢のお城の王冠（head・SR） | 公式の所在地は松山市西野町。施設が市町の境にまたがるため、入口の位置を確かめて市町を決める（いまは OSM の区域の中心＝砥部町） |
| ready | 大 | 砥部焼伝統産業会館 | `tobeyaki_kaikan` | verified | high | 80 | 砥部焼模様の和装（top・SR） |  |
| ready | 中 | 砥部町陶街道ゆとり公園 | `ehime_38402_06` | verified | medium | 100 | 陶器のペンダント（accessory・R） |  |
| ready | 中 | 道の駅ひろた（追加候補） | `ehime_38402_07` | verified | medium | 100 | 山里のしいたけ帽子（head・R） |  |
| ready | 中 | 砥部町陶芸創作館（追加候補） | `ehime_38402_08` | verified | high | 100 | 絵付け職人の筆（accessory・R） |  |
| hold | 大 | 愛媛県立とべ動物園 | `ehime_38402_01` | verified | なし | 150 | ホッキョクグマの着ぐるみ（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 砥部焼陶芸館 | `ehime_38402_03` | verified | なし | 100 | 陶芸家のエプロン（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 七折梅園 | `ehime_38402_04` | verified | なし | 100 | 梅の花かんざし（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 銚子ダム | `ehime_38402_05` | verified | なし | 100 | 湖畔の探検服（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 陶板の道・陶祖ヶ丘（追加候補） | `ehime_38402_09` | verified | なし | 100 | 陶祖の作務衣（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 内子町（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 八日市・護国の町並み | `ehime_38422_01` | verified | high | 78 | 和ろうそくの旅人着物（top・SR） | 木蠟資料館上芳我邸 と 193m のため、半径を 150m → 96m にした / 高昌寺 と 157m のため、半径を 96m → 78m にした |
| ready | 中 | 木蠟資料館上芳我邸 | `ehime_38422_02` | verified | medium | 96 | 和ろうそくのランタン（accessory・R） | 八日市・護国の町並み と 193m のため、半径を 100m → 96m にした |
| ready | 中 | 商いと暮らし博物館 | `ehime_38422_03` | verified | high | 100 | 昔ながらの商人服（top・R） |  |
| ready | 中 | 道の駅 内子フレッシュパークからり | `ehime_38422_04` | verified | medium | 100 | フルーツバスケット（accessory・R） |  |
| ready | 中 | 高昌寺（追加候補） | `ehime_38422_08` | verified | medium | 78 | 涅槃仏の安らぎ数珠（accessory・R） | 八日市・護国の町並み と 157m のため、半径を 100m → 78m にした |
| ready | 中 | 五十崎凧博物館（追加候補） | `ehime_38422_09` | verified | high | 100 | 大凧合戦のけんか凧（accessory・R） |  |
| ready | 中 | 道の駅 小田の郷せせらぎ（追加候補） | `ehime_38422_10` | verified | medium | 100 | 小田の木工リュック（accessory・R） |  |
| hold | 中 | 石畳清流園 | `ehime_38422_05` | verified | なし | 100 | 水車小屋の農園衣装（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 弓削神社 | `ehime_38422_06` | verified | low | 100 | 木橋の旅人御守り（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 小田深山渓谷 | `ehime_38422_07` | verified | なし | 100 | 紅葉のマント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| excluded | 大 | 内子座 | `uchikoza` | excluded | low | 80 | 伝統舞台の華やか衣装（top・SR） | 閉館・休館：耐震補強を含む保存修理工事のため2024年9月2日から約4年間休館中（再開は2029年春頃の見込み）。工事中は内子座裏の楽屋（9時〜16時30分、年末年始休）を有料で一般公開。周辺に工事に伴う道路規制あり。 |

## 伊方町（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 道の駅 伊方きらら館 | `ehime_38442_02` | verified | high | 100 | 海のきらめきペンダント（accessory・R） |  |
| ready | 中 | せと風の丘パーク | `ehime_38442_04` | partially_verified | medium | 100 | 風車の冒険マント（accessory・R） | 所在地か営業状況の一部が公式で未確認 |
| ready | 中 | 佐田岬はなはな（追加候補） | `ehime_38442_07` | verified | high | 100 | しらすの漁師ハチマキ（head・R） |  |
| hold | 大 | 佐田岬灯台 | `ehime_38442_01` | verified | なし | 150 | 最西端の灯台守衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 道の駅 佐田岬半島ミュージアム | `ehime_38442_03` | verified | medium | 100 | 岬の農園帽（head・R） | OSM の地物名（道の駅瀬戸町）と名称が違い、同じ施設か要確認 |
| hold | 中 | 三崎港 | `ehime_38442_05` | partially_verified | medium | 100 | フェリーの船長帽（head・R） | 佐田岬はなはな（中）と同じチェックイン地点。はなはなにまとめる |
| hold | 中 | ムーンビーチ井野浦 | `ehime_38442_06` | verified | low | 100 | 月夜のビーチサンダル（shoes・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 伽藍山展望台（追加候補） | `ehime_38442_08` | verified | なし | 100 | 三つの海の展望スコープ（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 須賀公園（追加候補） | `ehime_38442_09` | verified | なし | 100 | ウバメガシの森の葉冠（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 松野町（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 四万十川学習センター おさかな館 | `ehime_38484_03` | verified | high | 100 | カワウソのペット（pet・R） |  |
| ready | 中 | 森の国ぽっぽ温泉 | `ehime_38484_04` | verified | medium | 70 | 森の温泉浴衣（top・R） | 道の駅 虹の森公園まつの と 198m のため、半径を 100m → 99m にした / 芝不器男記念館 と 141m のため、半径を 99m → 70m にした |
| ready | 中 | 芝不器男記念館（追加候補） | `ehime_38484_06` | verified | high | 70 | 俳人の句帳と筆（accessory・R） | 森の国ぽっぽ温泉 と 141m のため、半径を 100m → 70m にした |
| hold | 大 | 滑床渓谷 | `ehime_38484_01` | verified | なし | 150 | 滑床の水流マント（accessory・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 道の駅 虹の森公園まつの | `ehime_38484_02` | verified | medium | 99 | 虹色の冒険帽（head・R） | 四万十川学習センター おさかな館 と 40m しか離れていない（チェックインの範囲が重なる） / 森の国ぽっぽ温泉 と 198m のため、半径を 100m → 99m にした |
| hold | 中 | 河後森城跡 | `ehime_38484_05` | verified | なし | 100 | 山城の武将帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 天ヶ滝公園（追加候補） | `ehime_38484_07` | verified | なし | 100 | 大蛇伝説の滝しぶきマント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 目黒ふるさと館（追加候補） | `ehime_38484_08` | partially_verified | なし | 100 | 江戸の山形模型の測量帽（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |

## 鬼北町（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 大 | 道の駅 広見森の三角ぼうし | `ehime_38488_01` | verified | medium | 150 | 鬼王の角兜（head・SR） |  |
| ready | 中 | 奈良山等妙寺史跡公園（追加候補） | `ehime_38488_06` | verified | high | 100 | 山寺の修行僧の法衣（top・R） |  |
| hold | 中 | 道の駅日吉夢産地 | `ehime_38488_02` | verified | なし | 100 | 鬼の守護アクセサリー（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 成川渓谷 | `ehime_38488_03` | verified | なし | 100 | 清流の冒険マント（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 節安ふれあいの森 | `ehime_38488_04` | verified | なし | 100 | 森のレンジャー衣装（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 高月温泉 | `ehime_38488_05` | verified | なし | 100 | 鬼北の温泉浴衣（top・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 安森鍾乳洞（追加候補） | `ehime_38488_07` | verified | なし | 100 | 鍾乳洞の探検ヘルメット（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 鬼北総合公園（追加候補） | `ehime_38488_08` | verified | low | 100 | 吊り橋の冒険ブーツ（shoes・R） | チェックイン地点の確からしさが低い（low） |

## 愛南町（南予）

| 判定 | ランク | スポット | ID | 公式確認 | 座標 | 半径 | 限定アイテム | メモ |
|---|---|---|---|---|---|---:|---|---|
| ready | 中 | 道の駅みしょうMIC | `ehime_38506_05` | verified | high | 100 | 愛南ゴールドの帽子（head・R） |  |
| ready | 中 | 四国霊場第40番札所 観自在寺 | `ehime_38506_07` | verified | medium | 100 | 南予の巡礼衣装（top・R） |  |
| ready | 中 | ゆらり内海（追加候補） | `ehime_38506_10` | verified | high | 100 | 潮湯の湯けむりタオル（accessory・R） |  |
| ready | 中 | 南レク城辺公園（追加候補） | `ehime_38506_12` | verified | medium | 100 | 大森山の桜の髪飾り（head・R） |  |
| hold | 大 | 宇和海海域公園 | `ehime_38506_03` | verified | なし | 150 | サンゴ礁の海洋探検衣装（top・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 大 | 高茂岬 | `ehime_38506_01` | verified | なし | 150 | 南の絶景マント（accessory・SR） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 南レク御荘公園 | `ehime_38506_04` | verified | low | 100 | 南国スポーツウェア（top・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 外泊「石垣の里」 | `ehime_38506_06` | partially_verified | low | 100 | 石垣の旅人マント（accessory・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 鹿島 | `ehime_38506_08` | partially_verified | low | 100 | 南国の鹿カチューシャ（head・R） | チェックイン地点の確からしさが低い（low） |
| hold | 中 | 須ノ川公園 | `ehime_38506_09` | verified | なし | 100 | シュノーケルアクセサリー（accessory・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| hold | 中 | 松軒山公園（追加候補） | `ehime_38506_11` | verified | なし | 100 | ジャンボスライダーのゴーグル（head・R） | OSM で安全なチェックイン地点を特定できない（現地確認が必要） |
| excluded | 大 | 紫電改展示館 | `ehime_38506_02` | excluded | なし | 150 | レトロ飛行士の帽子（head・SR） | 閉館・休館：建て替え（リニューアル）工事のため2026年9月1日から休館。現在の建物の隣に新展示館を建設中で、2027年秋頃に開館予定。隣接するこども動物園も工事のため2025年10月から休園、宇和海展望タワーは2019年7月から運行休止。 |
