# 設計書：愛媛県全 20 市町のスポット拡張と 3 段階スポット

要件は [requirements.md](./requirements.md)、作業の順番は [tasks.md](./tasks.md) を参照。
調査の結果は [docs/spot-research/REPORT.md](../../../docs/spot-research/REPORT.md) にある。

## 1. 現状（2026-12-02 時点の調査）

| 項目 | 現状 | 場所 |
|---|---|---|
| 中・大スポット | 13 件（大 5・中 8、8 市町）。20 市町のうち 12 市町は 0 件 | `frontend/src/data/spots.ts`、`public.spots`（001・006） |
| 小スポット | 1,931 件（OSM のお店だけ、node のみ）。全件を 1 つの JSON（111 KB）で読み、2km 以内の 30 件を出す | `frontend/public/data/ehime-small-spots.json`、`public.small_spots`（006・007） |
| アイテム | 27 件（初期 7・ガチャ 15・スポット限定 5）。限定はすべて SR で大スポットだけ | `frontend/src/data/items.ts`、`public.items` |
| 装備スロット | head・hair・top・bottom・shoes・accessory・background・pet（着せ替えで選べるのは hair 以外の 7 つ） | `public.equip_slot`、`features/wardrobe/slots.ts` |
| キャラクター | 16×22 のドット絵。描く順は、後ろの絵 → 体 → 顔 → bottom・shoes・top → 髪 → head・accessory | `features/character/characterLayers.ts` |
| 報酬（調査時点の本番。011 で 11 章の規則に変わる） | 大：初回 100＋限定アイテム、2 回目から 1 日 1 回 20。中：初回 50、2 回目から 1 日 1 回 10。小：1 日 1 回 5（1 日 10 か所まで） | `006_spot_tiers.sql`、`domain/spotTiers.ts` |
| 受け取りの記録 | `spot_rewards`（主キー：user_id＋reward_key）と、コイン台帳 `coin_transactions`（理由 `spot_reward` は 006 で追加済み） | 006 |
| 地図 | MapLibre GL JS、OpenFreeMap のベクトル地図、HTML のピン（Marker）。2026-12-08 に Leaflet 1.9 ＋ OSM 標準タイルから入れ替え | `features/map/SpotMap.tsx`、`features/map/mapStyle.ts` |
| AI 散策クエスト | Vercel Functions → Bedrock（Nova 2 Lite）。候補はフロントの 13 件だけ。経路は直線×1.3 で計算し直す。答えに候補以外の ID があれば採用しない | `backend/src/quests/*` |

## 2. 全体の方針

1. **スポットマスタは `public.spots` 1 つにする。** 小スポットも同じ表に `tier = 'small'` で入れる。
   - 範囲での検索・チェックイン・AI の候補・フィルターを、同じ形で扱える。
   - 006 の `small_spots` は消さない。取り込みが終わるまで、いまの画面（`check_in_small_spot`）のために残す。
2. **報酬の規則は設定の表 `public.spot_reward_rules` に置く。** スポットごとの上書きは `spots.coin_reward`・`reward_interval`・`checkin_radius_m` で行う。
3. **初回の訪問（`visits`）と、繰り返し受け取るコイン（`spot_rewards`）を分ける。**
   - 小スポットは図鑑の対象外なので、`visits` に入れない。
4. **チェックインは 1 つの関数 `private.spot_check_in` で判定する。** 大・中・小で共通。
   - `public.check_in` と `public.check_in_small_spot` は、引数と戻り値の形を変えずに中身だけ置き換える。いまの画面がそのまま動く。
5. **小スポットの地図表示は静的なファイルで配る。** Vercel の CDN から 0.05 度のマスごとの JSON を配る。
   - Supabase の通信量を使わない。
   - チェックインの判定には、Supabase に入れた同じデータを使う。
6. **中・大スポットのマスタ（説明・情報源つき、約 120〜200 件）はビルド時に作る JSON にする。**
   - フロントは冒険の画面を開いたときにだけ読む。
   - AI のサーバーは同じ JSON を取り込んで使う。

```mermaid
flowchart LR
  OSM[(OpenStreetMap<br/>Overpass：一括 1 回)] -->|fetch-small-spots.mjs| SQL010[010 小スポット SQL]
  OSM -->|fetch-small-spots.mjs| Tiles[public/data/small-spots/*.json<br/>0.05度のマス]
  Research[docs/spot-research/raw<br/>公式情報の確認] --> Build[build-major-spots.mjs]
  OSMc[(OSM の座標<br/>coords/*.json)] --> Build
  Build --> SQL009[009 中・大スポット SQL]
  Build --> Major[中・大スポットの JSON]
  SQL009 --> DB[(Supabase<br/>public.spots)]
  SQL010 --> DB
  Tiles --> Map[冒険の地図]
  Major --> Map
  Major --> AI[AI 散策クエスト<br/>Vercel Functions]
  Map -->|check_in RPC| DB
```

## 3. データベース（008_spot_system_v2.sql）

### 3.1 `public.spots`（広げる）

| 列 | 型 | 内容 |
|---|---|---|
| spot_id | text PK | 既存の ID はそのまま。新しい中・大は `ehime_<市町コード>_<連番>`、OSM の小は `osm_<node/way/relation>_<番号>` |
| name | text | 1〜80 文字 |
| prefecture_code / municipality_code / municipality | text | 既存。市町はチェックイン地点の行政区域 |
| region | text | 東予・中予・南予 |
| tier | text | `large` / `medium` / `small`（006 の制約を広げる） |
| category | text | 分類（3.4 を参照） |
| latitude / longitude | float8 | **チェックイン地点**の座標（施設の中心ではない） |
| checkin_radius_m | int | スポットごとの半径（10〜1000） |
| coin_reward / reward_interval | int / text | null なら設定の値を使う |
| reward_item_id | text | 小は必ず null（制約）。大は必須（006 の制約） |
| description | text | 公式情報を要約した説明（400 文字まで） |
| source / source_id / source_url | text | `manual` / `research` / `osm` / `municipal_open_data`。OSM と自治体データは (source, source_id) で一意 |
| verified_at | timestamptz | 確認・取得した日時 |
| is_active | bool | 閉店・休館・移転で false。訪問の記録は残す |
| created_at / updated_at | timestamptz | |

インデックスは 3 つ。

- `spots_bbox_idx (tier, latitude, longitude) where is_active`：表示範囲の検索
- `spots_municipality_idx`：市町ごとの集計
- `spots_source_unique_idx`：重複の防止

数万件なら B-tree の範囲検索で足りるので、PostGIS は使わない。Supabase では有効にできるため、件数が 10 万件を超えたら GiST（geography）を検討する。

### 3.2 `public.spot_reward_rules`（新規・設定）

| tier | coin_reward | reward_interval | default_radius_m | accuracy_allowance_m | max_accuracy_m | daily_claim_limit |
|---|---:|---|---:|---:|---:|---:|
| large | 100 | once | 150 | 50 | 200 | なし |
| medium | 30 | weekly | 100 | 50 | 200 | なし |
| small | 10 | daily | 50 | 30 | 200 | 10（仮。11 章を参照） |

- 許容する距離は、半径に GPS の誤差を足した値（`checkin_radius_m + min(誤差, accuracy_allowance_m)`）。
- 誤差が `max_accuracy_m`（200m）を超えたら `low_accuracy` で拒否する。
- 誰でも読めるが、書き込みは SQL Editor か service_role からだけにする。

### 3.3 `public.spot_rewards`（広げる）＝報酬の履歴

要件の項目は、次のように対応する。

| 要件の項目 | 列 |
|---|---|
| user_id | `user_id` |
| spot_id | `spot_id`（OSM のお店は `osm_id` も持つ） |
| reward_period_key | `reward_period_key`（新規）。`D:2026-12-02`、`W:2026-11-30`（その週の月曜）、`once` のどれか |
| coins_awarded | `coins` |
| claimed_at | `created_at` |

二重の受け取りは 3 か所で防ぐ。

- 一意のインデックス `(user_id, spot_id, reward_period_key)`
- 既存の主キー `(user_id, reward_key)`
- 台帳の一意のインデックス `coin_transactions (user_id, ref_key) where reason = 'spot_reward'`。既存データに重複があれば作らず、知らせる

さらに `private.lock_user`（`coin_balances` の行ロック）で、同じユーザーの処理を 1 つずつ行う。

006 の記録は `reward_period_key` が null のまま残る。受け取り済みかどうかは、キーの形ではなく「期間の初日以降の記録があるか」で判定するので、規則を変える前に受け取った分も二重に数えない。

### 3.4 分類（category）とフィルター

| フィルター | category |
|---|---|
| コンビニ | convenience |
| 飲食店 | restaurant・cafe・fast_food・bakery |
| 公園 | park |
| 神社・寺院 | shrine・temple |
| 歴史・文化 | castle・museum・historic_site・culture・monument・artwork・library |
| 自然 | nature・viewpoint |
| 温泉 | onsen |
| 商業施設 | supermarket・drugstore・pharmacy・bookstore・clothes・general_store・commercial・shopping_street・michi_no_eki |
| （その他） | station・bus_stop・post_office・community_centre・sports_centre・landmark |

### 3.5 RPC

| 関数 | 呼べる人 | 内容 |
|---|---|---|
| `check_in(spot_id, lat, lng, accuracy, via, quest_id, demo)` | authenticated | 3 段階共通のチェックイン（中身を `private.spot_check_in` に置き換える）。戻り値の項目は 3.6 |
| `check_in_small_spot(osm_id, …)` | authenticated | いまの画面用。取り込み済みのお店は新しい規則で、まだのお店は 006 の `small_spots` で判定する |
| `get_small_spot_status()` | authenticated | 1 日の上限を設定から読むようにした |
| `get_spots_in_bbox(min_lat, min_lng, max_lat, max_lng, tiers, limit)` | anon・authenticated | 範囲のスポット（公開情報だけ）を配列の配列で返す。詳細は下 |
| `get_spot_statuses(spot_ids[])` | authenticated | 最大 200 件。訪問日・いま受け取れるか・次に受け取れる日時。フィルター「報酬獲得可能」と詳細画面で使う |
| `get_zukan_summary()` | authenticated | 市町ごとの大・中の数と訪問数、限定アイテムの数と所持数。小は訪問件数・行った場所の数・今週の件数 |

`get_spots_in_bbox` は次のように動く。

- 範囲は 3 度四方まで。
- 小スポットは 0.25 度四方（約 25km）より狭いときだけ返す。
- 最大 2,000 件。超えたら `truncated`。

`private.titles_json` も置き換える。称号の「〇か所チェックイン」は、中・大だけを数える。

### 3.6 チェックインの流れ（`private.spot_check_in`）

1. スポットが有効か（`is_active`）を確かめる。
2. デモのときは `require_demo`。
3. 緯度・経度が正しいかを確かめる。
4. GPS の誤差が 200m 以下か。超えていれば `low_accuracy`。
5. ハバーサイン式（`private.distance_m`）で距離を測る。許容する距離を超えていれば `too_far`。
6. `lock_user` で、同じユーザーの処理を 1 つずつ行う。
7. 中・大で `visits` がなければ、次を行う。
   - `visits` を作る。AI 経由かどうかは `ai_quests` で確かめる。
   - 限定アイテムを付与する（`on conflict do nothing`）。
8. 期間の報酬がまだで、小の 1 日の上限にも届いていなければ、次を行う。
   - `spot_rewards` に入れる。
   - `add_coins` で台帳と残高を更新する。
   - 大（once）は初回の訪問のときだけ。
9. 戻り値
   - いまの `CheckInResult` の項目
   - 足した項目：`rewardInterval`・`alreadyClaimed`・`limitReached`・`nextRewardAt`・`todayCount`・`dailyLimit`

1〜9 は 1 つの RPC（1 つのトランザクション）で行う。途中で失敗したら、すべて取り消される。利用者の座標はどこにも保存しない。

## 4. 中・大スポットのデータ（009・調査の結果）

調査の手順は次のとおり。

1. `docs/spot-research/RESEARCH_RULES.md` に従い、公式の情報源で名称・所在地・営業状況・安全な地点を確かめた。記録先は `raw/*.json`。
   - 依頼の候補 172 件と、追加の候補 65 件（公式で確認：205 件、一部未確認：30 件、閉館：2 件）
2. `COORDS_RULES.md` に従い、座標を OSM の地物から写した。推測で作った座標はない。記録先は `coords/*.json`。
3. `node frontend/scripts/spots/build-major-spots.mjs` で、次の 3 つに分けた。
   - ready：公式で確認済み、かつ OSM に安全な地点がある
   - hold：保留。理由を書く
   - excluded：閉館・長期休館

結果（2026-12-02）：ready 121 件（大 29・中 92）、hold 114 件、excluded 2 件（内子座・紫電改展示館）。20 市町すべてに ready が 1 件以上ある。市町ごとの一覧は REPORT.md。

主な決まり（`build-major-spots.mjs` の `DECISIONS`）は次のとおり。

- **既存の 13 件**
  - ID・座標・半径・限定アイテムを変えない。
  - 依頼どおり、石手寺・大洲城・マイントピア別子・砥部焼伝統産業会館は中から大に上げる。上げたスポットには限定アイテムを足す。
  - 内子座は長期休館（2029 年春ごろまで）なので `is_active = false` にする。
- **同じ地点の候補はまとめる**：八幡浜港→みなっと、三崎港→はなはな、姫鶴平→四国カルスト、愛媛民藝館→西条郷土博物館。
- **地点が近い 2 件**は、チェックインの範囲が重ならないよう半径を小さくする（最小 40m）。重なってしまうときは片方を保留にする。
- **民間の商業施設**（エミフル MASAKI・レスパスシティ）は、施設側の了解と、購入不要の共用広場の確認がとれるまで保留にする。

座標の多くは、建物や区域の中心にある。リリース前に、地図か現地で入口前の位置を確かめる（tasks.md の 2-4）。

## 5. 限定アイテム

- **スロットへの割り当て**（`slotOf`）

  | アイテムの種類 | スロット |
  |---|---|
  | 帽子・兜・冠・かんざし・笠 | head |
  | 衣装・着物・浴衣・甲冑・制服 | top。全身の衣装は、上の絵を体の 13〜19 行目まで伸ばし、下の服を覆う。描く順は bottom → shoes → top なので、上が前に出る |
  | マント・リュック | accessory。`visual.back` で体の後ろにも描く（既存の「夕焼けのマント」と同じ） |
  | ペンダント・御守り・バッグ・扇子など | accessory |
  | 靴・サンダル | shoes |
  | カワウソ | pet（8×8） |

  既存の頭身・大きさ・座標・レイヤーの順・解像度は変えない。
- **レア度（仮）**：大は SR、中は R。SSR を付ける大スポット（しまなみ海道・石鎚山・四国カルストなど）と、SR にする中スポットは未定（11 章）。
- **ガチャ**：`acquisition = 'spot'` にするので、通常ガチャ（`acquisition = 'gacha'` だけを引く）には出ない。
- **仮の絵**
  - `ItemMaster` に `artStatus: 'final' | 'placeholder'` を足す。
  - 仮の絵は、スロットごとの共通の型（例：上の服の形）に、スポットのランクの色（金・青）をのせたもの。
  - 画面には「仮の絵」と小さく出す。
  - 本番の絵は、アイテム ID ごとに `data/items/spot/*.ts` へ分けて差し替える。一覧に出るまで読み込まない（遅延読み込み）。
- **説明**：`regionalFeature`（調査で確かめた地域の事実、40 文字以内）から作る。
- **能力**：アイテムで歩数やコインが有利になることはない。見た目だけ。

## 6. 地図・フィルター・詳細画面

### ピン

`TIER_STYLES` を次のように変える。

| ランク | 大きさ | 色と形 |
|---|---|---|
| 小 | 24px | 緑の丸・ドット絵の小さなピン |
| 中 | 36px | 青・ピンの上に星 |
| 大 | 48px | 金・ピンの上に王冠 |

色に頼らず、形（丸・星・王冠）と文字（小・中・大）でも区別できるようにする。

### 拡大率による出し分け

| 拡大率 | 出すもの |
|---|---|
| 〜10 | 大だけ |
| 11〜13 | 中・大 |
| 14〜 | すべて（小を含む） |

### クラスタリング

- `supercluster`（ISC ライセンス・約 30 KB）で計算し、MapLibre の Marker（HTML のピン）で描く。
- 拡大率は、これまでと同じ 256px タイル基準の値で決める（MapLibre の拡大率 ＋ 1）。表の境目（10・11・14）はそのまま使える。
- 中・大は 3 つ以上、小は 5 つ以上が近いときにまとめ、ピンに件数を出す。

### 範囲での取得

| 対象 | 取り方 |
|---|---|
| 中・大（約 120〜200 件） | 冒険の画面を開いたときに 1 回だけ JSON を読む。ブラウザのキャッシュも使う |
| 小 | 表示範囲に入る 0.05 度のマスの JSON だけを読む。読んだマスはメモリに残す（最大 60 マス、古いものから捨てる） |

- 小スポットは、拡大率 14 以上のときだけ読む。
- 判定は Supabase で行い、表示は静的なファイルで行う。

### フィルター

画面の上に横スクロールのチップを並べる。

- ランク、訪問状況、分類（3.4）
- 市町の選択
- 名前の検索（読み込み済みのデータを部分一致で検索）

「報酬獲得可能」は、表示中のスポットに `get_spot_statuses` で問い合わせる。200 件ずつ、30 秒キャッシュする。

### 詳細画面

`/adventure/spots/:id` に、要件 R8-1 の項目を出す。

- 小スポットは、限定アイテムの欄を出さない。
- 中・大の未獲得の限定アイテムは、シルエット（`brightness(0)`）で出す。
- 次に受け取れる日時は、`nextRewardAt` を日本時間で出す。

## 7. AI 散策クエスト

- **候補の出し方**（`selectQuestCandidates` を広げる）

  | モード | 候補 |
  |---|---|
  | 短時間（15〜30 分） | 1.5km 以内の小 4＋中 1 |
  | 地域探索 | 小 3＋中 3 |
  | 観光散策 | 中 3＋大 3 |

  - 訪問済みの中・大は後ろに回す。
  - AI に渡す候補は最大 8 件にする（`AI_QUEST_MAX_CANDIDATES` の上限 8）。
  - 小スポットは、サーバーが中・大の JSON と小スポットのマスの JSON から、出発地点のまわりで選ぶ。Supabase は呼ばない。
- **検証**：いまの仕組み（ツールのスキーマで候補の ID だけにする・答えを検証する・距離と時間はサーバーで計算し直す）をそのまま使う。
- **経路の確認**
  - 経路検索サービスで徒歩の経路と時間を確かめられたら「徒歩ルート」として出す。確かめられないときは「訪問候補（直線距離の目安）」として出す。
  - サービスの候補（契約が必要。承認待ち）

    | 候補 | 特徴 |
    |---|---|
    | Amazon Location Service の Routes（Pedestrian） | Bedrock と同じ AWS で使え、利用者の座標を外部に出さない |
    | openrouteservice | 無料の Standard で 1 日 2,000 回・1 分 40 回まで |

- **回数の制限**：1 人 1 日 5 回と、Bedrock の設定はそのまま。

## 8. 小スポットの取得（fetch-small-spots.mjs）

- **1 回の実行で送る問い合わせは 1 回。** 結果は `frontend/scripts/spots/.cache` に保存し、7 日間は使い回す。
  - `--count`：件数だけ（軽い）
  - `--confirm`：本体の取得（重い。承認を得てから）
  - `--offline`：保存したデータから作り直す
- **市町の判定**：OSM の 20 市町の境界（admin_level=7、ref の 5 桁＝全国地方公共団体コード）で、点がどの市町にあるかを判定する。県外の点は捨てる。
- **除外するもの**
  - 名前のないもの
  - 学校・保育施設・病院・介護施設・社宅・墓地・事業所らしい名前のもの
  - `access=private/no`、廃業のタグがあるもの
  - 神社・寺院以外の宗教施設
  - 対角 600m を超える大きな公園（要確認の一覧に出す）
- **重複の除去**：同じ名前で 80m 以内のものを 1 件にまとめる（バス停の上り・下りなど）。
- **出力**
  - `010_small_spots_v2_data_1.sql`〜`_3.sql`：`public.spots` に `tier='small'` で upsert する。SQL Editor の大きさの上限のため 3 つに分ける。最後のファイルで、3 つとも入っていれば、今回のデータにない OSM の小を `is_active = false` にする。
  - 0.05 度のマスの JSON
  - 市町・分類ごとの件数

## 9. 性能と費用

| 項目 | 見込み | 対策 |
|---|---|---|
| Supabase のデータベース（Free：500MB） | スポット数万件で 20〜30MB。報酬の記録は、1 人 1 日 10 件なら 1,000 人で約 365 万行/年（約 0.5GB）になり、Free の上限に届く | 90 日より古い小スポットの記録を、日ごとの件数にまとめて消す処理（要承認）。または Pro（月 25 ドル・8GB） |
| Supabase の通信量（Free：5GB/月） | 小スポットの表示を Supabase から配ると、1,000 人×20 回/日×50KB で 1 日約 1GB | 小スポットの表示は Vercel の静的なファイルにする（6 章） |
| Vercel（Hobby） | 静的なファイルは CDN から配る。関数は AI だけ | Hobby は個人の非商用が条件。商用にするなら Pro（月 20 ドル） |
| Bedrock（Nova 2 Lite） | 入力 100 万トークンあたり 0.30 ドル、出力 2.50 ドル。1 回約 1,500＋500 トークンで約 0.002 ドル。全体の上限 200 回/日なら最大約 0.4 ドル/日 | 回数の制限とキャッシュはそのまま |
| 地図（OpenFreeMap） | 無料・登録不要。保証はない（止まることがある）。組み込む人は 18 歳以上が条件 | 出典を常に表示。事前の一括取得はしない。利用者が増えたら、愛媛の地図データを自分たちで配信することを検討 |
| 経路検索 | Amazon Location Service（従量課金。金額は料金表で要確認）か、openrouteservice（無料・1 日 2,000 回） | 契約は承認待ち。それまでは直線距離の目安で出す |

費用の出典は次のとおり。

- Supabase：[料金](https://supabase.com/pricing)、[通信量](https://supabase.com/docs/guides/storage/serving/bandwidth)
- Vercel：[Fair Use](https://vercel.com/docs/limits/fair-use-guidelines)
- Nova 2 Lite：[料金の一覧](https://models.litellm.ai/models/nova-2-lite)。Amazon の公式の料金表では確かめていない
- Amazon Location Service：[料金](https://aws.amazon.com/location/pricing/)
- openrouteservice：[フォーラムの説明](https://ask.openrouteservice.org/t/pricing-plan-from-the-api/5806/3)
- OpenFreeMap：[利用規約](https://openfreemap.org/tos/)、[使い方](https://openfreemap.org/quick_start)（2026-12-08 に確認）

いずれも 2026-12-02 に確認した。料金の文章は、出典の内容を言い換えて書いている。

## 10. 移行とリリースの順番

1. **承認**：008〜010 の SQL、報酬の規則（11 章）、経路検索サービスの採否。
2. **フロントエンドの準備**：新しい報酬の表示・限定アイテム（仮の絵）・地図・フィルターを作り、モックで確かめる。
3. **Supabase に 008 → 009 → (010) → 011 の順で実行する。** どれも何回実行してもよく、データは消さない。008・009 は 2026-12-02 に実行済み。011 は報酬の規則を 11 章のものに変える。010 は小スポットのデータで、011 の前でも後でもよい。
   - 008 を実行した時点で、本番のチェックインの報酬が新しい規則に変わる。そのため、フロントの公開と同じ日に行う。
4. **フロントを公開する。** いまの画面で使っている RPC の引数と戻り値は変えないので、順番が前後しても動かなくなることはない。
5. 小スポットを取り込み、問題がなければ、006 の `small_spots` と `check_in_small_spot` の後始末を検討する（消すかどうかは別に承認を得る）。

## 11. 決まったこと（2026-12-02）

報酬の規則は開発者が決め、残りは開発者の依頼で実装側が決めた。報酬の規則は `011_spot_rewards_v3.sql` と `domain/spotTiers.ts` に同じ値で持つ。

| | 初回 | 再獲得 | 条件 |
|---|---|---|---|
| 小 | 25 | 20 | 前に受け取ってから 10 時間（`repeat_min_hours = 10`、期間なし）。1 日 10 回まで（再獲得も 1 回と数える） |
| 中 | 100＋限定アイテム | 75 | 前に受け取ってから 72 時間あけ、月曜始まりの 1 週間に 1 回（日本時間） |
| 大 | 200＋限定アイテム | 150 | 日本時間の 1 か月に 1 回。月が替わるとリセット |

- 「初回」は、小はそのお店ではじめて受け取るとき、中・大ははじめて訪れたとき。限定アイテムは初回の訪問でだけ渡す。
- 受け取れるかは、報酬の記録の「前に受け取った日時」と「期間の始まり」で判定する（`private.spot_next_claim_at`）。記録のキーは `first`・`W:<月曜日>`・`M:<年月>`・`H:<日時>` で、二重付与を主キーで防ぐ。
- 11 章の旧案は次のように決めた。
  1. 小の 1 日の上限：10 回のまま（案 B）。
  2. バス停：取らない（`--with-bus-stops` で取れる）。
  3. 旧規則からの切り替え：011 で上の規則に変える。
  4. すでに訪れた人への限定アイテム：011 で配る（`on conflict do nothing`）。訪問済みの人の次の受け取りは再獲得の額になる。
  5. レア度：SSR は石鎚山・四国カルスト・来島海峡大橋の 3 件。ほかの大は SR、中は R。
  6. 内子座：休館中は無効（009 で実施済み）。
  7. 松山城：いまの地点のまま（東雲口駅は 568m 離れ、天守の観光と合わない）。
  8. 民間の商業施設：保留のまま（施設の了解がないため）。
  9. 電波の入らない場所：保留のまま。
  10. 経路検索サービス：契約しない。いまの直線×1.3 の目安のまま。

## 11-旧. 未確定事項（2026-12-02 に上のとおり決めた）

1. **小スポットの 1 日の上限**。いまは 10 か所×10 コインで、1 日最大 100 コイン（ガチャ 2 回分）。歩数のコインは 1 万歩で 100 コイン。
   - 案 A：5 か所（50 コイン）
   - 案 B：10 か所のまま
   - 案 C：10 か所＋6 か所目からは 5 コイン
   - 追加の案：直前の小スポットから 100m 以上離れていないと受け取れない、または 2 分間あける（密集地での連続チェックイン対策）
2. **バス停を小スポットにするか**。道路の脇に立ち止まることになり、件数も多い。案：報酬なし（地図に出すだけ）にするか、取らない。
3. **既存の規則からの切り替え**
   - 大の「2 回目から 1 日 20 コイン」をやめる。
   - 中を「初回 50・1 日 10」から「1 週間に 30」にする。
4. **すでに中スポットを訪れた人への限定アイテム**。初回だけの付与なので、何もしなければもらえない。
   - 案：009 で、訪問済みの人に配る SQL を足す。
5. **レア度**：大の SSR、中の SR をどのスポットにするか。
6. **内子座**：休館中（2029 年春ごろまで）は無効にしてよいか。楽屋だけを中スポットにする案もある。
7. **松山城のチェックイン地点**：いまは山頂の天守（半径 150m）。調査では、ふもとのロープウェイ東雲口駅を勧めている。
8. **民間の商業施設**（エミフル MASAKI・レスパスシティ・休暇村）を登録するか。登録するなら施設側の了解をとる。
9. **電波の入らない場所**（節安ふれあいの森・小田深山渓谷）を、登録しないか、電波の入る地点に移すか。
10. **経路検索サービスの契約**：Amazon Location Service か openrouteservice か。

## 12. 実装上の問題点

- **スポットとアイテムのデータが 2 か所にある。** フロントの TS と SQL に重複している。
  - 中・大は `build-major-spots.mjs` から両方を作る（TS は今後の作業）。
  - 手で直すと食い違うので、生成物は直さない。
- **限定アイテムが 116 件増える。** ドット絵の制作は、仮の絵で先に公開し、順に差し替える。
- **地図の作り直しが必要。** いまの `SpotMap` は、訪問が増えるたびに地図ごと作り直し、ピンを `SPOTS` の何番目かで探す。数千件では遅いので、レイヤーの差し替えに変える。
- **座標を確かめる手間が大きい。** OSM の座標は建物や区域の中心が多い。入口前の安全な地点かは、ready の 121 件も含めて確認が必要（とくに城・寺社・道の駅）。
- **保留のスポットが多い。** 114 件の多く（79 件）は、OSM に安全な地点の地物がない。現地か地図で地点を決める作業が要る。
- **Overpass の混雑。** 公開のサーバーは 502・504 を返すことが多い。今回も小スポットの件数の取得に 2 回失敗したので、時間をおいて 1 回だけ実行する。
- **位置情報の偽装は防げない。** 1 日の上限・距離・誤差の判定で被害を小さくするだけ。
