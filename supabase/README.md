# Supabase（オンライン化）

EhimeWalk を Supabase でオンライン化するための SQL です。いまはフェーズ1・2（調査・設計と SQL の作成）まで終わっています。画面はまだモック API（localStorage）で動いていて、Supabase にはつながっていません。

| ファイル | 内容 |
|---|---|
| `migrations/001_initial_schema.sql` | 型・テーブル・インデックス・RLS・トリガー・RPC・マスタデータ |
| `tests/001_rpc_rls_test.sql` | 動作確認の SQL（最後に ROLLBACK するのでデータは残らない） |

## SQL Editor での実行手順

1. https://supabase.com でプロジェクトを作る。Region は **Northeast Asia (Tokyo)** を選ぶ
2. **Authentication → Sign In / Providers** で **Allow anonymous sign-ins** をオンにする（初回は匿名でサインインするため）
3. **SQL Editor → New query** に `migrations/001_initial_schema.sql` の中身を全部貼り、**Run** を押す
   - 「Success. No rows returned」と出れば成功。2 回実行しても壊れない
4. 新しい query に `tests/001_rpc_rls_test.sql` を貼って **Run** を押す
   - エラーが出なければ合格。失敗すると `NG: …` で止まる（そのときの文を教えてください）
   - テスト用のユーザーを `auth.users` に作ってから ROLLBACK で取り消すので、データは残らない
5. **Table Editor** で、`public` のテーブル一覧にこのファイルのテーブルがあり、すべて「RLS enabled」になっていることを確かめる

管理者にするとき・やめるとき（017 のあと。SQL Editor で実行）：

```sql
select public.admin_grant('XXXX-XXXX');         -- 管理者にする（フレンドID。ハイフンはあってもなくてもよい）
select public.admin_grant('XXXX-XXXX', false);  -- やめる
```

018 のあとは、アプリの画面からも管理者になれる（キャラクターの名前を「admin」、ユーザー名を合言葉にする）。合言葉は SQL Editor で作る（下の「名前とユーザー名で決まるアカウント（018）」）。

## テーブル

| テーブル | 内容 | クライアントから |
|---|---|---|
| `items` `gacha_rates` `spots` `titles` `common_quests` `daily_missions` `main_quests` | マスタ | 誰でも読める |
| `profiles` | ユーザー名・フレンドコード・目標・称号・デモ用か | 自分の行だけ読める |
| `characters` `character_equipment` | 見た目・装備（持っていてスロットが合うアイテムしか入らない） | 自分の行だけ |
| `inventory` | 所持アイテム（重複なし） | 自分の行だけ |
| `coin_balances` `coin_transactions` | 残高（マイナス不可）と台帳 | 自分の行だけ |
| `step_records` | 日付ごとの歩数・取得元・検証状態・付与済みコイン | 自分の行だけ |
| `gacha_draws` | ガチャの履歴 | 自分の行だけ |
| `visits` | スポットの訪問（座標は保存しない） | 自分の行だけ |
| `friendships` `cheers` | フレンド関係・応援 | 自分が関わる行だけ |
| `quest_claims` | クエスト報酬の受け取り（クエスト × 期間ごとに 1 回） | 自分の行だけ |
| `ai_quests` | AI が提案したクエスト（サーバーだけが書く） | 自分の行だけ |
| `activity_days` `demo_history` | 利用した日・デモ操作の履歴 | 自分の行だけ |
| `private.ai_quota_reservations` | AI の回数の予約 | 読めない |

書き込みはすべて RPC（関数）からだけです。テーブルに INSERT・UPDATE・DELETE の権限もポリシーも付けていません。

## RPC

ログイン中のユーザー（`authenticated`、匿名サインインを含む）が呼べるもの。本人は `auth.uid()` で決めます。

| 関数 | 画面の操作（`frontend/src/api/types.ts` の GameApi） |
|---|---|
| `get_session()` | getSession（プロフィール・キャラクター・称号） |
| `complete_onboarding(username, character_name, appearance, top_item_id, bottom_item_id)` | キャラクター作成（1 回だけ） |
| `update_profile(patch)` / `update_character(patch)` | マイページの変更 |
| `equip_item(slot, item_id)` | 着せ替え |
| `sync_steps(source, days)` | 歩数の同期とコインの付与 |
| `get_point_balance()` / `claim_login_bonus()` | 所持コイン・ログインボーナス（026 から、デイリークエストの「アプリをひらく」を受け取る） |
| `draw_gacha()` | ガチャ |
| `check_in(spot_id, latitude, longitude, accuracy_m, via, quest_id, demo_location)` | GPS チェックイン |
| `get_ranking(scope, mode)` | ランキング（mode：`web` / `official`） |
| `get_friends()` / `find_user_by_friend_code(code)` / `send_friend_request(code)` / `respond_friend_request(user_id, accept)` / `remove_friend(user_id)` / `send_cheer(user_id, reaction)` | フレンド |
| `get_common_quests()` / `claim_common_quest(quest_id)` | グローバルクエスト（以前の「みんなのクエスト」） |
| `get_daily_missions()` / `claim_daily_mission(mission_id)` | デイリークエスト（毎日 4 つ。1 つでみかんポイント 10、全部でコイン 50）。026 |
| `get_main_quests()` / `claim_main_quest(quest_id)` | メインクエスト（第1章〜第6章。報酬はコイン）。026 |
| `get_activity_summary()` / `get_ai_quota()` | 利用状況・AI の残り回数 |
| `delete_my_data()` | データ削除 |
| `demo_add_coins(amount)` / `demo_add_steps(steps)` / `demo_get_history(limit)` / `demo_prepare_showcase()` | デモ操作（デモ用アカウントだけ） |

`service_role`（サーバーだけ）が呼べるもの：`ai_quota_reserve(user_id, global_limit)`、`ai_quota_commit(reservation_id, quest_id, title, spot_ids, model, generated_by)`、`ai_quota_release(reservation_id)`、`admin_set_demo_account(user_id, is_demo)`。

エラーは `message` に決まったコード（`insufficient_points`、`item_not_owned`、`invalid_slot`、`invalid_input`、`not_found`、`demo_unavailable`、`not_authenticated`）、`hint` に画面に出せる日本語が入ります。

## 画面から Supabase につなぐ（フェーズ3）

画面側の実装は `frontend/src/api/supabaseApi.ts`（GameApi と同じ形）と `frontend/src/lib/supabase.ts` です。`VITE_API_MODE` で切り替えます。設定しなければ、いままでどおりモックで動きます。

自分の PC で試すとき：

1. `frontend/.env.example` をコピーして `frontend/.env.development.local` を作り、`VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY`（`sb_publishable_` で始まるキー）を入れる
2. `VITE_API_MODE=supabase` にして `npm run dev`
3. 開くと匿名でサインインし、キャラクター作成から始まる（データは Supabase に保存される。上の「モック動作中」の帯は出ない）

ブラウザで試したテスト用のユーザーは、Supabase の **Authentication → Users** に残ります。要らなければそこで削除してください（関連するデータも一緒に消えます）。

## 公開版をオンラインにする（フェーズ4）

1. SQL Editor で `migrations/002_ai_quota_status.sql` を実行する（AI の残り回数をサーバーから確かめる関数）
2. Supabase の **Project Settings → API Keys** で、秘密のキー（`sb_secret_…`）を作る。チャットや GitHub には貼らない
3. Vercel の **Settings → Environment Variables** に、下の表の 5 つを **Production** で追加する
4. 再デプロイする（環境変数は次のデプロイから効く。`VITE_` で始まる値は画面のビルドに入る）

| 名前 | 値 | 公開してよいか |
|---|---|---|
| `VITE_API_MODE` | `supabase` | よい |
| `VITE_SUPABASE_URL` | プロジェクトの URL | よい（ブラウザに入る） |
| `VITE_SUPABASE_ANON_KEY` | 公開用のキー（`sb_publishable_…`） | よい（RLS で守る前提のキー） |
| `SUPABASE_URL` | プロジェクトの URL | サーバー用 |
| `SUPABASE_SECRET_KEY` | 秘密のキー（`sb_secret_…`） | **秘密**。Sensitive にする。`VITE_` を付けない |

- 秘密のキーは、AI の回数を数える Vercel Functions（`backend/src/limits/supabaseQuota.ts`）だけで使う。ブラウザ・GitHub・チャットには絶対に出さない
- `SUPABASE_URL` と `SUPABASE_SECRET_KEY` があると、AI 散策クエストはログイン中の Supabase のユーザーだけが使え、1 人 1 日 5 回を Supabase で数え、提案したクエストを `ai_quests` に記録する（チェックインの「AI 経由」の判定に使う）
- 画面だけをオンラインにして、サーバー側の 2 つを入れなかった場合は、AI の回数はこれまでどおり実行環境ごとのメモリで数える
- 切り替えると、これまで端末（localStorage）に保存していた進み具合は引き継がれない（最初から始まる）

### 名前とユーザー名で決まるアカウント（018）

| キャラクターの名前 | ユーザー名 | なるもの | できること |
|---|---|---|---|
| **admin** | **合言葉** | 管理者 | 管理者ツールのすべて（集計・利用者を調べる・テスト用の操作・ABCD-2345 を自分にする） |
| **demo** か **デモ** | **demo** か **デモ** | テスト用のアカウント | テスト用の操作だけ（歩数・コインの追加、現地にいるものとしてのチェックイン、発表用データ、操作ガイド）。効くのは自分のアカウントだけ |

- キャラクター作成のときか、マイページの「名前・見た目を変える」で設定する。大文字・小文字、全角・半角は区別しない
- 合言葉は SQL Editor で作る。推測されないよう、見まちがえにくい 12 文字をランダムに作り、そのときに 1 回だけ表示する（自分では決めない。合言葉はハッシュだけを残す）
  ```sql
  select public.admin_new_passphrase();        -- 新しい合言葉を作る（前の合言葉は使えなくなる）
  select public.admin_new_passphrase(false);   -- 合言葉を使えなくする（いまの管理者はそのまま）
  ```
- 合言葉で管理者になると、ユーザー名は「admin」として保存する（合言葉はユーザー名に残らない）
- 名前が「admin」で合言葉が違うときは、エラーになり、何も保存しない。管理者でない人は、名前・ユーザー名を「admin」にできない
- 片方だけ「demo」は、ふつうのアカウント
- 028 から：テスト用のアカウントは、名前とユーザー名がどちらも「デモ」（demo）のときだけ。マイページで名前かユーザー名をデモでなくして保存すると、ふつうのアカウントに戻る（発表用のデータで名前が変わっても、保存し直すまではテスト用のまま）
- 028 から：「すべてのデータを削除する」で、管理者・テスト用のアカウントもやめ、AI の今日の回数も戻る（フレンドIDは変わらない）
- 028 より前は、テスト用のアカウントは名前を変えてもテスト用のままだった。SQL Editor で戻すときは：
  ```sql
  update public.profiles set is_tester = false, is_demo = (friend_code = 'ABCD2345') where friend_code = 'XXXX0000';
  ```
- 管理者とテスト用のアカウントは、ランキング・集計に入らない（`is_demo`）。ABCD-2345 と同じく、`is_demo` のアカウントへのフレンド申請はすぐ承認される（001・003 からの決まり）
- 017 を実行し直したら、018 も実行し直す（017 がテスト用のアカウントの `is_demo` を戻すため）。018 は何回実行してもよい

### 管理者ツール（017）

017 から、ユーザー名「デモ」だけでデモモードになることはなくなった（018 で、名前とユーザー名の両方を demo にする形になった）。

- 管理者は `profiles.is_admin`。SQL Editor の `admin_grant` で付ける（018 のあとは、名前 admin ＋ 合言葉でもなれる）
- テスト用の操作（`demo_*` の関数、現地にいるものとしてのチェックイン）は、管理者と（018 のあとは）テスト用のアカウントだけ。サーバーが `private.require_demo` で確かめる。ふつうのアカウントが呼ぶと `demo_unavailable`。集計・利用者を調べる・ABCD-2345 を自分にする、は管理者だけ（`private.require_admin`）
- 004・005・017 を 018 のあとに実行し直したら、018 も実行し直す
- 管理者は `is_demo` も true になり、ランキングと集計に入らない。やめると戻る
- 017 を実行すると、管理者と ABCD-2345 の持ち主のほかは `is_demo` を false に戻す（前に「デモ」で作った人も、ふつうのアカウントになる）
- 管理者ツールの画面は `/admin`（マイページのメニューの「管理者ツール」。管理者のときだけ出る。テスト用のアカウントには「テスト用ツール」として、テスト用の操作だけが出る）
  - 概要：`admin_get_dashboard()`。利用者数・使った人・歩数・チェックイン・AIクエスト・ガチャ・iPhone の取り込み、14 日の日ごとの数、よく訪れられた観光地、市町ごとのチェックイン。管理者とテスト用のアカウントは数えない
  - 利用者を調べる：`admin_find_user(フレンドID)`。登録日・最後に使った日・残高・7 日の歩数・訪問数・フレンド数など。位置は残していないので出ない
  - テスト用の操作を画面に出す：この端末だけの切り替え（`localStorage` の `ewq.admin.testMode`）。オンのときだけ、ホームの歩数の追加・スポットの「テスト：着いた」・操作ガイドが出る
  - 「ABCD-2345 を自分にする」：`admin_take_presenter_code()`。前の持ち主は新しいIDになり、管理者でなければふつうのアカウントに戻る
- ABCD-2345 へのフレンド申請は、これまでどおりすぐに承認される
- 004・005 を 017 のあとに実行し直すと、キャラクター作成がユーザー名で決まる形に戻るので、そのあとに 017 を実行し直す。017 は何回実行してもよい
- `tests/003_friend_id_test.sql`・`tests/004_demo_by_username_test.sql`・`tests/005_demo_mode_for_judges_test.sql` は、017 のあとは通らない（ユーザー名でデモになる前の決まりを確かめているため）。017 のあとは `tests/017_admin_tools_test.sql` を使う

### （017 より前）デモモードと発表用アカウント（フレンドID：ABCD-2345）

017 を実行すると、この節の決まりはなくなる。記録のために残している。

`003_fixed_friend_id.sql` → `004_demo_by_username.sql` → `005_demo_mode_for_judges.sql` の順に実行しておく。

| キャラクター作成のユーザー名 | なるもの | フレンドID |
|---|---|---|
| **デモ**（または `demo`） | デモモード（審査・お試し用）。最初に操作ガイドが出る | その人だけのふつうのID（何人でも同時に使える） |
| **発表用デモ** | 発表用のデモ用アカウント（発表で使う 1 台だけ） | **ABCD-2345** |

- デモモードでは、ホームのデモ操作・マイページの「発表用デモ」と「操作ガイド」・スポットの「デモ用チェックイン」が出る。デモの歩数とデモモードのアカウントは、正式なランキングに入らない
- 最初の画面（キャラクター作成）に「審査・お試しの方へ：ユーザー名に『デモ』と入力」の案内がある
- 審査の人が「デモ」で作っても、ABCD-2345 は動かない（005 より前は「デモ」で ABCD-2345 が移っていた）
- ABCD-2345 は 1 人だけ。発表の端末を替えたときは、新しい端末で「発表用デモ」で作れば移る（前の人はデモモードのまま新しいIDになる）
- ABCD-2345 へのフレンド申請は、すぐに承認される
- SQL Editor から指定することもできる：`select public.admin_make_demo_account('いまのフレンドID');`
- 合言葉を変えたいときは、`private.demo_usernames()`（デモモード）・`private.presenter_usernames()`（発表用）の中身を書き換えて実行し直す（画面の案内とガイドの開始は `frontend/src/features/tour/tourStore.ts` の `DEMO_USERNAMES`）

### 大・中・小スポット（006）

`006_spot_tiers.sql` → `007_small_spots_data.sql` の順に実行すると、スポットに大きさ（大・中）とコインの報酬が付き、中スポット 8 か所と小スポット（愛媛県内のお店 1,931 件）のチェックインが使えるようになる。動作確認は `tests/006_spot_tiers_test.sql`。007 は `frontend/scripts/build-small-spots.mjs` が作る（OpenStreetMap のデータ、ODbL）。

| 大きさ | 場所 | 報酬 |
|---|---|---|
| 大スポット | 愛媛を代表する観光地 5 か所 | はじめて限定アイテム＋100 コイン、2 回目から 1 日 1 回 20 コイン |
| 中スポット | それなりに知られた場所 8 か所（萬翠荘・石手寺・子規記念博物館・大洲城・内子座・糸山公園・マイントピア別子・砥部焼伝統産業会館） | はじめて 50 コイン、2 回目から 1 日 1 回 10 コイン |
| 小スポット | 近くのコンビニやお店（OpenStreetMap） | 同じお店は 1 日 1 回 5 コイン、1 日 10 か所まで |

- 受け取った報酬は `spot_rewards` に記録する（座標は持たない。小スポットはお店の ID と名前だけ）
- 小スポットのお店の場所は、サーバーの `small_spots` で判定する（登録されていないお店ではチェックインできない）

### 愛媛県全域の 3 段階スポット（008〜011）

設計は `.kiro/specs/ehime-spot-expansion/`、調査の結果は `docs/spot-research/REPORT.md`。

| ファイル | 内容 | 作り方 |
|---|---|---|
| `migrations/008_spot_system_v2.sql` | spots の拡張（小スポットも入れる）、報酬の設定 `spot_reward_rules`、報酬の履歴の期間キー、二重付与の防止、チェックインの置き換え、範囲の検索・状況・図鑑の RPC | 手で書いたもの |
| `migrations/009_major_spots_data.sql` | 中・大スポット（20 市町）と限定アイテム | `node frontend/scripts/spots/build-major-spots.mjs` |
| `migrations/010_small_spots_v2_data_1.sql`〜`_3.sql` | 小スポット 4,701 件（OSM、県全域。2026-12-02 取得。2026-12-07 にサークルK・サンクスと出入口の点 25 件を外して作り直した）。SQL Editor で実行できる大きさ（約 140KB）に 3 つに分けた | `node frontend/scripts/spots/fetch-small-spots.mjs --confirm` |
| `migrations/011_spot_rewards_v3.sql` | 報酬の規則を「初回・再獲得」の形に変える。訪問済みの人に限定アイテムを配る。SSR の 3 件 | 手で書いたもの |
| `tests/008_spot_system_v2_test.sql` | 008 の動作確認（最後に ROLLBACK）。011 のあとは通らない | |
| `tests/011_spot_rewards_v3_test.sql` | 011 の動作確認（最後に ROLLBACK）。012 のあとは通らない | |
| `migrations/012_mikan_points.sql` | みかんポイント。歩数は 10 歩 = 1 みかんポイント（コインは付かない）。中・大スポットの限定アイテムは、訪れたあとにみかんポイントで交換（R 300・SR 600・SSR 1,000。`public.exchange_spot_item`） | 手で書いたもの |
| `tests/012_mikan_points_test.sql` | 012 の動作確認（最後に ROLLBACK）。015 のあとは通らない（交換のポイントを 10 分の 1 にしたため。015 のあとは `tests/015_mikan_points_per_100_steps_test.sql` で確かめる） | |
| `migrations/013_close_stale_small_spots.sql` | なくなったお店（サークルK・サンクス 22 件）と、お店の出入口・駐車場入口の点 3 件を、小スポットから外す（`is_active = false`。記録は消さない）。何回実行してもよい | 手で書いたもの |
| `migrations/014_iphone_step_import.sql` | iPhone のヘルスケアの歩数を「ショートカット」で取り込む（10 分だけ使える 1 回限りの合言葉 `create_step_import_token`、合言葉で受け取る `import_steps_with_token`、`get_step_import_status`）。`sync_steps` の中身を `private.sync_steps_core` に移した。説明は `docs/iphone-shortcut.md` | 手で書いたもの |
| `migrations/015_mikan_points_per_100_steps.sql` | みかんポイントを 100 歩 = 1 にする（前は 10 歩 = 1）。交換のポイントも 10 分の 1（N 20・R 30・SR 60・SSR 100）。持っているポイントと付与済みの数は、はじめて実行したときだけ 10 で割る。数える歩数は、登録した日から後の、アプリを開いた日とその次の日だけ（デモ用アカウントは除く）。015 のあとに 012・014 を実行し直すと止まる。002〜006 などを実行し直したら、最後に 015 を実行し直す | 手で書いたもの |
| `tests/015_mikan_points_per_100_steps_test.sql` | 015 の動作確認（最後に ROLLBACK）。012 のテストは 015 のあとは通らない | |
| `migrations/016_reach_80m.sql` | チェックインできる範囲を、どのスポットも 80m 以上にする（地図の自分のまわりの円・半径 80m の中のスポットをタップしてチェックインするため）。小スポットは 50m → 80m。009・011 を実行し直したら、016 も実行し直す | 手で書いたもの |
| `migrations/017_admin_tools.sql` | デモモードをやめて、管理者ツールにする（`is_admin`、`admin_grant`・`admin_get_dashboard`・`admin_find_user`・`admin_take_presenter_code`。テスト用の操作は管理者だけ）。説明は上の「管理者ツール（017）」 | 手で書いたもの |
| `tests/017_admin_tools_test.sql` | 017 の動作確認（最後に ROLLBACK）。003〜005 のテストは 017 のあとは通らない | |
| `migrations/018_name_roles.sql` | 名前とユーザー名で、管理者（名前 admin ＋ 合言葉）・テスト用のアカウント（名前とユーザー名が demo / デモ）になる。`is_tester`、`admin_new_passphrase`。説明は上の「名前とユーザー名で決まるアカウント（018）」 | 手で書いたもの |
| `tests/018_name_roles_test.sql` | 018 の動作確認（最後に ROLLBACK。合言葉の作り直しも元に戻る） | |
| `migrations/019_character_gender.sql` | キャラクターの性別（`characters.gender`：`boy` / `girl`）。いまのキャラクターは男の子。キャラクター作成と見た目の変更で受け取る（性別を送らない古い画面からは男の子）。018 を実行し直したら、019 も実行し直す | 手で書いたもの |
| `tests/019_character_gender_test.sql` | 019 の動作確認（最後に ROLLBACK） | |
| `migrations/020_friends_safety.sql` | フレンド機能：届いた応援（`receivedCheers`・`unseenCheers`・`mark_cheers_seen`）、応援の今日の回数（`cheersToday`・`cheerLimit`）、ブロック（`user_blocks`・`block_user`・`unblock_user`）、管理者が名前を直す（`admin_rename_user`）、101 位以下も本当の順位（`get_ranking` の `referenceRank`）、下のメニューのしるし（`get_social_badge`）。**画面（feature/global-friends）を公開する前に実行する**。015 を実行し直したら、020 も実行し直す（データ削除の関数を 020 が置き換えているため） | 手で書いたもの |
| `tests/020_friends_safety_test.sql` | 020 の動作確認（最後に ROLLBACK）。27 項目 | |
| `migrations/021_food_slot.sql` | 装備の種類に「食べ物」（`food`。右手に持つ）を足す。**これだけで 1 回実行する**（enum に足した値は、その実行が終わるまで使えないため、022 とまとめない） | 手で書いたもの |
| `migrations/022_ehime_gacha_items.sql` | ガチャに愛媛のアイテム 28 種を足す（食べ物 8 種を含む。ガチャは全部で 43 種）。確率と `draw_gacha` は変えない。021 のあとに、別の実行で実行する（021 がまだなら、分かるメッセージで止まる）。名前などは `frontend/src/data/ehimeGachaItems.ts` と同じ | 手で書いたもの |
| `tests/022_ehime_gacha_items_test.sql` | 021・022 の動作確認（最後に ROLLBACK）。11 項目 | |
| `migrations/023_gacha_duplicate_mikan.sql` | ガチャで持っているアイテムが出たとき、コインの変換（いままでどおり）に足して、みかんポイントも付ける（N 2・R 5・SR 15・SSR 50。`gacha_rates.duplicate_mikan_points`）。`draw_gacha` を置き換え、`mikanRefund` を返す。みかんポイントの理由に `gacha_duplicate` を足す。022 のあとに実行する。値は `frontend/src/data/items.ts` の `GACHA_DUPLICATE_MIKAN` と同じ | 手で書いたもの |
| `tests/023_gacha_duplicate_mikan_test.sql` | 023 の動作確認（最後に ROLLBACK）。10 項目 | |
| `migrations/024_ur_duplicate_100.sql` | ガチャでウルトラレア（SSR）が重複したときのコインを 50 → 100 にする（変換コインの上限も 50 → 100）。ほかのレア度とみかんポイントは変えない。023 のあとに実行する。値は `frontend/src/data/items.ts` の `GACHA_DUPLICATE_COINS` と同じ | 手で書いたもの |
| `tests/024_ur_duplicate_100_test.sql` | 024 の動作確認（最後に ROLLBACK）。5 項目 | |
| `migrations/025_ai_guide_quota.sql` | AI 観光ガイドの利用回数を、AI 散策クエストと別に数える（1 人 1 日 5 回。アプリ全体の上限も別）。予約の記録に `kind`（`quest` / `guide`）を足し、`ai_quota_reserve`・`ai_used_today` はクエストだけを数えるようにした。新しい関数：`ai_guide_quota_reserve`・`ai_guide_quota_status`（service_role 専用）。024 のあとに実行する。**Vercel の AI のサーバーを新しくする前に実行する**（ないと、ガイドだけが使えない） | 手で書いたもの |
| `tests/025_ai_guide_quota_test.sql` | 025 の動作確認（最後に ROLLBACK）。17 項目 | |
| `migrations/026_quests_v2.sql` | クエストを「通常クエスト（デイリー・メイン）」「グローバルクエスト」「AIクエスト」にする。デイリークエスト（毎日 4 つ。「アプリをひらく」＋ 種類のちがう 3 つをランダム。1 つでみかんポイント 10、全部でコイン 50）と、メインクエスト（第1章〜第6章・48 こ。章のゴールの大スポットを訪れて次の章へ。報酬はコイン）。ログインボーナス（10 コイン）は「アプリをひらく」になり、`claim_login_bonus` もそれを受け取る。新しいテーブル：`daily_missions`・`daily_mission_sets`・`main_quests`・`main_quest_claims`。`balance_json`・`reset_user_data` も置き換える。025 のあとに実行する（020・012 を実行し直したら、026 も実行し直す。データの削除と残高の関数を 026 が置き換えているため）。値は `frontend/src/domain/dailyMissions.ts`・`mainQuests.ts` と同じ | 手で書いたもの |
| `tests/026_quests_v2_test.sql` | 026 と 027 の動作確認（最後に ROLLBACK）。32 項目 | |
| `migrations/029_demo_steps_with_iphone.sql` | iPhone（ヘルスケア）・Android の歩数を取り込んだ日にも、テスト用の操作で歩数を足せるようにする（`demo_add_steps`。001 では断っていた）。足した歩数は「テストで追加」として別に記録し、その日はランキングに入らない。みかんポイントは合計の 100 歩で 1。028 のあとに実行する | 手で書いたもの |
| `migrations/028_full_reset.sql` | 「すべてのデータを削除する」（`delete_my_data`）で、AI の利用回数の記録も消し（今日の回数が戻る）、管理者・テスト用のアカウントもやめる（`is_admin`・`is_tester` を false、`is_demo` は ABCD-2345 の持ち主だけ）。テスト用のアカウントは名前とユーザー名がどちらもデモのときだけにする（`apply_name_role`）。発表用のデータ（`demo_prepare_showcase`）はテスト用のまま。027 のあとに実行する。018 を実行し直したら、028 も実行し直す。テストは `tests/001_rpc_rls_test.sql`・`tests/018_name_roles_test.sql` | 手で書いたもの |
| `migrations/027_daily_without_global.sql` | デイリークエストから「グローバルクエストの報酬を 1 つ受け取る」（`global_1`）をなくす（1 人ではむずかしいため）。これからは「アプリをひらく」＋ 歩数・チェックイン・ガチャから 1 つずつ。今日のミッションに `global_1` が入っている人は、入っていない種類のいちばんやさしいミッションに入れかえる。026 のあとに実行する（026 を実行し直したら、027 も実行し直す） | 手で書いたもの |

- 012（2026-12-04 に本番で実行済み）：実行するまでの歩数はコインでもらい済みなので、みかんポイントはさかのぼって付けない。いままでのコインと、持っている限定アイテムはそのまま。012 のあとに 011 を実行し直すと止まる（チェックインが限定アイテムを無料で配る形に戻るため）

- 実行の状況：008〜011 は本番で実行済み（2026-12-03 に、小 4,726・中 92・大 29 と 011 の報酬の表を確認）。014〜016 は 2026-12-08 に本番で実行済み（016：半径 80m 未満のスポット 0 件を確認）（015：登録前の日を数えないことを確認）。017 は 2026-12-09 に本番で実行済み（ログインしていない呼び出しは `admin_get_dashboard`・`admin_find_user`・`admin_take_presenter_code`・`admin_grant`・`demo_add_coins` のどれも permission denied になることを確認）。018 は 2026-12-09 に本番で実行済み（合言葉も作成済み。ログインしていない呼び出しは `admin_new_passphrase` が permission denied になることを確認）。019 は 2026-12-09 に本番で実行済み（`characters.gender` の列があることを確認）。013 は 2026-12-07 に本番で実行済み（有効な小スポット 4,701 件・外した 25 件を確認）。020 は本番で抜けていたため、2026-12-11 に 020 → 026 の順に実行した（それまでは、データ削除が `user_blocks` がないために失敗し、`get_social_badge` などもなかった。実行後、匿名のアカウントで「キャラクター作成 → デイリークエストを受け取る → `delete_my_data`」が通り、残高が 0 に戻ることを確認）。
- 実行し直してよいのは 002〜005・007・009・010・011・013・014・015。012 を実行し直したら、014 も実行し直す（データの削除の関数を 014 が置き換えているため）。001・006・008 は、後のファイルを実行したあとに実行すると、チェックインなどの関数が古い規則に戻るため、ファイルの先頭で止めるようにした（001 は 006 のあと、006 は 008 のあと、008 は 011 のあと）。関数を作り直したいときは 011 を実行し直す。010 は `_1` → `_2` → `_3` の順に実行する（011 の前でも後でもよい。同じタブに貼り替えて実行してよい）。1 つのファイルにすると SQL Editor が「Query is too large」で実行しない。`_3` は、3 つとも入っているときだけ、今回のデータにない古い小スポットを無効にする。
- 011 の規則（2026-12-02 決定。`frontend/src/domain/spotTiers.ts` と同じ値）
  - 小：初回 25 コイン。同じお店は前に受け取ってから 10 時間あけると 20 コイン。1 日 10 回まで
  - 中：初回 100 コイン＋限定アイテム。前に受け取ってから 3 日（72 時間）あけ、月曜始まりの 1 週間に 1 回 75 コイン
  - 大：初回 200 コイン＋限定アイテム。日本時間で月が替わるごとに 1 回 150 コイン
- 011 を実行したあとは、`tests/011_spot_rewards_v3_test.sql` で確かめる（006・008 のテストは額が違うため通らない）。
- 報酬の額・間隔・半径・1 日の上限は、`public.spot_reward_rules` を SQL Editor で更新すれば変えられる（`first_coin_reward`・`coin_reward`・`repeat_min_hours`・`reward_interval`・`daily_claim_limit`）。画面の説明は `spotTiers.ts` にあるので、変えたらそちらも合わせる。011 を実行し直すと、この表は 011 の値に戻る。

匿名のアカウントは、そのブラウザに保存されたログイン情報で続いています。ブラウザのデータ（サイトデータ）を消すと別のアカウントになるので、もう一度作ってください。

## 注意

- **GPS の不正は完全には防げません。** 位置はブラウザが送る値なので、位置を偽装するアプリを使えば現地にいなくてもチェックインできます。座標の妥当性・誤差・距離の確認はしていますが、現地にいることの証明にはなりません
- **匿名サインインは何度でもやり直せます。** ブラウザのデータを消すと新しいアカウントになるため、1 人 1 日 5 回の AI の制限は、アカウント単位の目安です。料金を本当に守るのは、アプリ全体の 1 日の上限（`ai_quota_reserve` の `global_limit`、既定 200）です。Supabase の Authentication の設定で、匿名サインインの回数制限と CAPTCHA を有効にしてください
- 実際の Supabase では、まだ実行していません。PGlite（PostgreSQL 18.6 を WebAssembly で動かしたもの）に、Supabase のロールと `auth` スキーマの最小限のまねを作って確かめました。Supabase の PostgreSQL（15 / 17）での実行は未確認です
- ガチャの同時実行（連打）は、ユーザーごとの行ロック（`coin_balances` の FOR UPDATE）で順番に処理する作りですが、複数の接続での確認はまだしていません
