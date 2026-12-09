# 根拠資料の記録

地域課題、目標値、スポット情報の根拠を記録する。根拠を確認できていない主張は「未確認」と書く。
二次資料（公的機関以外がまとめたもの）から得た数値は、原典を確かめるまで「二次資料」と明記し、発表では原典の値を使う。

## 健康

| 内容 | 出典 | URL | 確認日 | アプリでの使い方 |
|---|---|---|---|---|
| 健康日本21（第三次）の歩数の目標値：20〜64 歳 8,000 歩/日、65 歳以上 6,000 歩/日 | 厚生労働省 e-ヘルスネット「健康日本21（第三次）における身体活動・運動の目標」、目標値の提案根拠は厚労科研 分担研究報告書（井上茂） | https://kennet.mhlw.go.jp/information/information/exercise/s-00-001 / https://kenkounihon21-3rd.net/R4-report/R4-3.pdf | 2026-11-11 | 歩数目標の初期値（6,000 歩）、マイページの目標の参考表示、健康ミッションの考え方 |
| 普通歩行（平地、67m/分 ≒ 時速 4km）は 3.0 メッツ | 厚生労働省 e-ヘルスネット「生活活動のメッツ表」（国立健康・栄養研究所の身体活動のメッツ表に基づく） | https://kennet.mhlw.go.jp/tools/pdf/mets.pdf | 2026-11-12 | 消費カロリーの推定（3.0 METs・時速 4km） |
| 平らで固い地面の歩行の METs：3.2km/時 2.8、4.0km/時 3.0、4.5〜5.1km/時 3.5、5.6km/時 4.3、6.4km/時 5.0、7.2km/時 7.0（コード 17152〜17230） | 国立健康・栄養研究所「改訂版『身体活動のメッツ（METs）表』」（2012。2011 Compendium of Physical Activities に基づく） | https://www.nibn.go.jp/eiken/programs/2011mets.pdf | 2026-12-04 | ホームの消費カロリー：センサーで測った歩く速さから METs を決める（`domain/health.ts`） |
| 歩幅の目安は「身長×0.37〜0.45」で計算するのが一般的 | オムロン ヘルスケア「商品・サービスに関するよくあるご質問」 | https://www.faq.healthcare.omron.co.jp/faq/show/4195?category_id=411&site_domain=jp | 2026-12-04 | 身長だけ入れたときの歩幅（身長×0.45）。自分で測った歩幅を入れればそちらを使う |
| **最新**：愛媛県の 1 日の平均歩数（20〜64 歳、年齢調整値）は男性 8,289 歩（95% 信頼区間 6,715〜9,863、43 人）、女性 7,134 歩（6,095〜8,174、50 人）。全国は男性 8,564 歩、女性 7,291 歩。令和 6 年国民健康・栄養調査（拡大調査）第 4 部 第 69 表、e-Stat の公開日 2026-09-11 | 厚生労働省「令和6年国民健康・栄養調査」第69表 歩数の平均値（20～64歳、性・都道府県別、年齢調整値）（e-Stat） | https://www.e-stat.go.jp/stat-search/files?page=1&layout=datalist&lid=000001490391 / https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040502233&fileKind=0 | 2026-12-07 | 発表資料の現状説明。女性は健康日本21の目標 8,000 歩に約 870 歩足りない。男性は目標を上回る。男女とも全国平均より少ないが、県の人数が少なく信頼区間が広いので、「全国より少ない」とは言い切らない。**順位は使わない** |
| 愛媛県の 1 日の平均歩数（20〜64 歳、年齢調整値）、平成 28 年：男性 7,845 歩（95% 信頼区間 6,886〜8,804、128 人）、女性 6,945 歩（6,552〜7,338、188 人）。全国は男性 7,779 歩、女性 6,776 歩。熊本県は調査なし | 厚生労働省「平成28年国民健康・栄養調査」第4部 第56表 歩数の平均値（20-64歳、性・都道府県別、年齢調整値）（e-Stat）。前に使った二次資料（統計グラフでみた「日本のカタチ」）の値と一致した | https://www.e-stat.go.jp/stat-search/files?page=1&layout=datalist&toukei=00450171&tstat=000001041744&cycle=7&tclass1=000001111535 / https://www.e-stat.go.jp/stat-search/file-download?statInfId=000031666337&fileKind=0 | 2026-12-07 | 過去の値（推移の参考）。発表では上の令和 6 年の値を使う。なお、前に書いていた e-Stat の表（stat_infid=000013164898）は平成 18〜22 年の第 120 表で、別の表だった |
| **最新**：令和 4 年の健康寿命（日常生活に制限のない期間の平均）で、愛媛県は男性 71.82 年（47 都道府県で 43 位、ワースト 5 位）、女性 75.42 年（26 位）。全国は男性 72.57 年、女性 75.45 年。過去の愛媛県：男性 平成 28 年 71.33 年（46 都道府県で 45 位）、令和元年 71.50 年（46 位）。女性 平成 28 年 74.59 年（32 位）、令和元年 74.58 年（44 位） | 厚生労働省 第4回健康日本21（第三次）推進専門委員会（令和6年12月24日）資料1-1「健康寿命の令和4年値について」（厚生労働科学研究で算出。資料は 95% 信頼区間も考えて比べるよう注意している） | https://www.mhlw.go.jp/stf/newpage_47780.html / https://www.mhlw.go.jp/content/10904750/001363069.pdf | 2026-12-07 | 健康増進が県の課題であることの根拠。順位は資料の図の並びから数えた。次の値（令和 7 年値）は国民生活基礎調査の結果を待って厚生労働省が算出する |
| 平成 28 年の健康寿命で、愛媛県の男性は全国ワースト 2 位、女性は全国 32 位（厚生労働省の公表値について知事が言及） | 愛媛県「平成29年度3月知事定例記者会見（平成30年3月20日）の要旨」 | https://www.pref.ehime.jp/governor/teirei/kaiken300320.html | 2026-11-12 | 過去の値。上の厚生労働省の資料の平成 28 年の並びと一致した。発表では令和 4 年の値を使う |
| 愛媛県の県民健康づくり計画「えひめ健康づくり21」と指標の評価 | 愛媛県 | https://www.pref.ehime.jp/soshiki/14.html / https://www.pref.ehime.jp/uploaded/attachment/94926.pdf | 2026-11-12 | 県の健康指標の確認先。歩数の県の目標値は**未確認**（計画本文で確認する） |

## 観光

| 内容 | 出典 | URL | 確認日 | アプリでの使い方 |
|---|---|---|---|---|
| 松山城：現存 12 天守の 1 つ、標高 132m の勝山山頂に本丸 | 松山市公式ホームページ、松山城公式サイト | https://www.city.matsuyama.ehime.jp/kanko/kankoguide/shitestukoen/matsuyamajyo/sougouannnai.html / https://www.matsuyamajo.jp/guide/ | 2026-11-11 | スポット説明 |
| 道後温泉本館：明治 27 年改築、平成 6 年に公衆浴場として初めて国の重要文化財に指定、保存修理工事は令和 6 年 12 月に完了 | 道後温泉公式サイト | https://dogo.jp/ / https://dogo.jp/onsen/honkan | 2026-11-11 | スポット説明 |
| 今治城：藤堂高虎が築城、海水を堀に引き入れた海岸平城、別名「吹揚城」 | 今治市公式ホームページ | https://www.city.imabari.ehime.jp/museum/imabarijo/about/ / https://www.city.imabari.ehime.jp/kanko/spot/?a=106 | 2026-11-11 | スポット説明 |
| 中スポット 萬翠荘：大正 11 年に久松定謨伯爵が別邸として建てたフランス風の洋館、平成 23 年に国の重要文化財、設計は木子七郎。所在地 松山市一番町3丁目3-7 | 萬翠荘 公式サイト、文化遺産オンライン | https://bansuisou.org/about/ / https://bansuisou.org/information/ / https://online.bunka.go.jp/heritages/detail/246220 | 2026-11-25 | スポット説明 |
| 中スポット 石手寺：四国八十八か所 51 番札所、寺伝で神亀 5 年（728 年）創建、文保 2 年（1318 年）建立と伝わる二王門は国宝。所在地 松山市石手2丁目9-21 | 松山市公式ホームページ、愛媛県「えひめの文化財」 | https://www.city.matsuyama.ehime.jp/kanko/kankoguide/rekishibunka/bunkazai/kuni/isiteji_nioumon.html / https://www.pref.ehime.jp/ehimenotakara/01.html | 2026-11-25 | スポット説明 |
| 中スポット 子規記念博物館：道後公園の中の文学系の博物館、子規関係の収蔵資料は約 7 万点近く。所在地 松山市道後公園1-30 | 松山市立子規記念博物館、松山市公式ホームページ | https://shiki-museum.com/aboutus/overview.php / https://shiki-museum.com/aboutus/greeting.php / https://www.city.matsuyama.ehime.jp/hodo/202601/tubaki2026.html | 2026-11-25 | スポット説明 |
| 中スポット 大洲城：肱川のほとりの平山城、4 層 4 階の天守を平成 16 年に史料をもとに木造復元、櫓 4 棟が現存。所在地 大洲市大洲903 | 大洲城公式ウェブサイト、大洲市ホームページ | https://ozucastle.jp/ozu_castle/ / https://ozucastle.jp/contact/ / https://www.city.ozu.ehime.jp/site/kanko/1223.html | 2026-11-25 | スポット説明 |
| 中スポット 内子座：大正 5 年に建てられた芝居小屋、国の重要文化財（平成 27 年指定）、2024 年 9 月から約 4 年間 改修工事で休館。所在地 内子町内子2102 は**二次資料**（まっぷるウェブ） | 内子町ホームページ、文化遺産オンライン、いよ観ネット | https://www.town.uchiko.ehime.jp/site/uchikoza/ / https://online.bunka.go.jp/heritages/detail/280463 / https://www.iyokannet.jp/spot/615 | 2026-11-25 | スポット説明 |
| 中スポット 糸山公園：しまなみ海道今治側の拠点、来島海峡大橋（世界初の三連つり橋）と来島海峡を一望、展望館で村上海賊を紹介。番地は**未確認** | 今治市、いよ観ネット | https://www.city.imabari.ehime.jp/kanko/spot/?a=95 / https://www.iyokannet.jp/spot/178 | 2026-11-25 | スポット説明 |
| 中スポット マイントピア別子：別子銅山の跡地を活用し平成 3 年に開業、道の駅、端出場エリアの観光坑道、東平は「東洋のマチュピチュ」。所在地 新居浜市立川町707-3 | マイントピア別子、新居浜市、国土交通省 四国地方整備局 | https://besshi.com/ / https://besshi.com/hadeba/mine-train/ / https://www.city.niihama.lg.jp/map/maintopia-hadeba.html | 2026-11-25 | スポット説明 |
| 中スポット 砥部焼伝統産業会館：砥部焼の歴史的資料・作品を展示、約 80 軒の窯元の作品を展示販売。所在地 砥部町大南335 は**二次資料**（駅探） | 砥部町、愛媛県 | https://www.town.tobe.ehime.jp/soshikikarasagasu/shoukoukannkouka/kankou/9/552.html / https://www.pref.ehime.jp/site/chuyo/4724.html | 2026-11-25 | スポット説明 |
| 中スポットの座標：OpenStreetMap（Nominatim）で検索した建物・敷地の位置。現地での確認は**未実施** | OpenStreetMap Nominatim | https://nominatim.openstreetmap.org/ | 2026-11-25 | チェックイン判定 |
| 愛媛県は「観光客数とその消費額」を昭和 44 年から毎年調査しており、令和 7 年分が公表されている | 愛媛県 観光振興課「令和7年観光客数とその消費額」 | https://www.pref.ehime.jp/page/65193.html | 2026-11-12 | 観光地別の入込状況の確認先。**数値は掲載の PDF で要確認** |
| 愛媛県の旅行者の約 95% は国内観光客で、旅行費用の高騰などで頭打ちが懸念されている | 愛媛県「令和7年度観光ブランド発信事業業務委託企画提案公募」の事業目的 | https://www.pref.ehime.jp/site/nyusatsu/107593.html | 2026-11-12 | 県内の人が県内を歩いて巡る「近場の観光」を促す根拠 |
| 愛媛県は観光振興基本計画の KGI として、令和 9 年までに観光消費額を年間 1,350 億円にする目標を掲げ、旅行者が「いつどこで何をしているか」を分析する観光データ基盤を運用している | 愛媛県「令和8年度愛媛県観光マーケティング機能強化業務委託企画提案公募」 | https://www.pref.ehime.jp/page/101888.html | 2026-11-12 | AI 提案経由の訪問・チェックインの記録（効果検証機能）が、県の観光データ分析の方向性と合うことの根拠 |
| 有名観光地への集中の度合い（観光地別の入込客数の偏り） | **未確認** | - | - | 「知名度の低いスポットへの訪問促進」の根拠（上の「観光客数とその消費額」の PDF で確認する） |

## 地図

| 内容 | 出典 | URL | 確認日 | アプリでの使い方 |
|---|---|---|---|---|
| 地図は OpenFreeMap のベクトル地図（OpenStreetMap のデータを毎週反映）を使う。無料・API キー不要で、出典（OpenFreeMap・OpenMapTiles・OpenStreetMap）を表示する。データは OpenStreetMap のライセンス（ODbL）に従う | OpenFreeMap「Terms of Service」「Quick Start」、OpenStreetMap「Copyright and License」 | https://openfreemap.org/tos/ / https://openfreemap.org/quick_start / https://www.openstreetmap.org/copyright | 2026-12-08 | 冒険画面の観光マップ（出典を地図の右下に常に表示） |
| 小スポット（近くのお店）は、愛媛県内の名前のあるお店（shop、カフェ・飲食店など）1,931 件を OpenStreetMap から 1 回だけ取得し、アプリ（frontend/public/data/ehime-small-spots.json）とサーバー（supabase/migrations/007）に同梱した。データは ODbL で、出典「© OpenStreetMap contributors」を画面に表示する。作り直しは frontend/scripts/build-small-spots.mjs。公開の Overpass API（overpass-api.de）はこの開発環境から 406 で使えなかったため、別の公開サーバー（maps.mail.ru）から取得した | OpenStreetMap「Copyright and License」、OpenStreetMap Wiki「Overpass API」 | https://www.openstreetmap.org/copyright / https://wiki.openstreetmap.org/wiki/Overpass_API | 2026-11-25 | 冒険画面の「近くの小スポット」（実行中は外部に問い合わせず、現在地を外に送らない） |
| サークルK・サンクスは、2018 年 11 月 30 日で国内の全店の営業が終わり、ファミリーマートへのブランドの切り替えが終わった | ファミリーマート ニュースリリース（2018-11-29） | https://www.family.co.jp/company/news_releases/2018/20181129_01.html | 2026-12-07 | OSM に古い名前で残っていた小スポット 22 件を外した（`supabase/migrations/013_close_stale_small_spots.sql`、取得スクリプトの `CLOSED_CONVENIENCE_NAME`）。お店の出入口・駐車場入口の点 3 件も外した。ほかのお店の閉店は、1 件ずつの確認が要るため**未確認** |

## 今後調べること

- 「えひめ健康づくり21」の歩数・運動習慣の目標値（e-Stat の歩数と最新の健康寿命は 2026-12-07 に確認済み）
- 「観光客数とその消費額」の PDF から、観光地別の入込客数（有名観光地への集中）
- 県内 20 市町の観光スポットと、商店街・文化施設の公式情報（スポットを増やすため）
- 「みきゃん」等の県キャラクターをアプリで使う場合の利用申請の手続き
