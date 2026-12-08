# EhimeWalk

> 歩く楽しさが、健康と愛媛の未来をつくる。

AI × 健康増進 × 観光活性化 × ゲーミフィケーションのウォーキングアプリです。「えひめAI地域課題解決コンテスト」に向けて開発しています。

歩数でみかんポイントを貯め、AI が提案する散策クエストで愛媛県内の観光スポットを訪れると、コインと、みかんポイントで交換できる地域限定アイテムが手に入ります。コインのガチャでキャラクターを着せ替えられます。

## 現在の状態

Web アプリとして動きます（Vercel で公開）。データはブラウザ内のモック API（端末の localStorage）に保存します。AI 散策クエストは Amazon Bedrock で提案を作ります（AI を設定していない環境では、登録スポットから規則で選ぶモックに切り替わり、画面に「モック」と表示）。進み具合は [tasks.md](.kiro/specs/ehime-walk-quest/tasks.md) を参照してください。

## ドキュメント

- [要件定義書](.kiro/specs/ehime-walk-quest/requirements.md)
- [設計書](.kiro/specs/ehime-walk-quest/design.md)
- [実装タスク](.kiro/specs/ehime-walk-quest/tasks.md)
- [根拠資料の記録](docs/evidence.md)
- [フェーズ2 AWS 連携の設計](docs/phase2-aws-design.md)
- [iPhone の歩数をショートカットで取り込む](docs/iphone-shortcut.md)
- [Android アプリ（ヘルスコネクトで歩数を読む）](docs/android-app.md)

## 動く機能

画面上の通貨は「コイン」と表示します（仕様書・コード内の「ポイント（pt）」と同じものです）。

- **キャラクター作成**（`/welcome`）：初回だけ。名前・髪型・髪色・肌色・目の色・最初の服
- **歩数計測**：スマートフォンの動きのセンサーで歩数を数えます。アプリを開くと自動で計測を始め、ホームの「歩数の計測」カードで止める・はじめるを切り替えられます。iPhone は初回に「動作と方向」の許可を求めます
  - アプリを閉じている間・画面が消えている間は数えられません（Web アプリの制限）。HealthKit / Health Connect 連携（アプリ版）で対応予定です
  - センサーの歩数は推定値として扱い、不正防止の確認ができるまで正式ランキングには入れません
- **みかんポイント**：100 歩 = 1 ポイント（1 日の上限なし。2026-12-08 から。前は 10 歩 = 1）。同じ歩数を何度同期しても二重に付与しません。訪れた中・大スポットの限定アイテムと交換します（R 30・SR 60・SSR 100）。数えるのは、登録した日から後の、アプリを開いた日とその次の日の歩数だけです
- **コイン**：スポットのチェックイン・1 日 1 回のログインボーナス（+10）・みんなのクエストでもらえます。ガチャに使います（2026-12-04 から、歩数ではコインは増えません）
- **ホーム**：スクロールしない 1 画面。みかんの形のメーター（今日の歩数・達成率・キャラクター）、消費カロリー・移動距離・歩いた時間、歩数のグラフ（`/steps`）。みかんポイントとコインは画面の上に出ます
- **ガチャ**（`/gacha`）：1 回 50 コイン。排出確率 N60% / R30% / SR9% / SSR1%。持っているアイテムが出たらレア度に応じたコインに変換
- **着せ替え**（`/gacha/wardrobe`）：場所ごとに所持アイテムを装備・解除
- **冒険**（`/adventure`）：上に常に地図（MapLibre GL JS ＋ OpenFreeMap のベクトル地図。OpenStreetMap のデータで、地名は日本語）。開く前に位置情報の使い道を説明して許可を求め、許可すると現在地に自分のキャラクターが歩いて表示されます（冒険画面を開いている間だけ取得し、送信・保存しません）。スポットはドット絵のオブジェクトで表示。地図の下のタブで切り替え
  - **スポット**：現在地から近い順の一覧、「地図で見る」、チェックインへ
  - **クエスト**：みんな共通のクエスト（毎日 3,000 歩・毎週 30,000 歩・みんなで 50 万歩・スポットめぐり）。達成したら報酬のコインを受け取れます
  - **AIクエスト**：出発地点・時間・興味・ペースから散策プランを提案（1 日 5 回まで）
  - **図鑑**：市町ごとの愛媛冒険図鑑。未訪問はシルエットとヒント、訪問済みははんこ・訪問日・獲得アイテム
- **スポット詳細**（`/adventure/spots/:spotId`）：GPS チェックイン（初回だけ限定アイテム）、AI 観光ガイド（登録した情報だけを表示）、情報源
- **フレンド**（`/friends`、下部メニューのランキングの左）：自分のフレンドコードのコピー・共有、フレンドコードで探して申請、届いた申請の承認・見送り、送った申請の取り消し、フレンドの解除、応援。いまの相手は架空のサンプルユーザーで、申請すると数秒後に承認されます（モック）
- **ランキング**：全ユーザー・愛媛県・フレンドの 3 タブ（いまは架空のサンプルユーザー）
- **マイページ**：名前・見た目・目標の変更、称号、歩数履歴、訪問履歴、利用の記録、設定、発表用デモ、データ削除

### デモ操作と発表用デモ

公開版でも使えます。デモで追加した歩数とコインは記録上区別し、正式ランキングには入れません。

- **デモ操作**：今日の歩数を +100 / +1,000 / +5,000 / +10,000 歩（ホームとマイページ）、コインを +100 / +500 / +1,000（マイページ）
- **発表用デモ**（マイページ）：「デモ用データで始める」で、キャラクター作成済み・過去 7 日分の歩数・コイン・アイテム・訪問済みスポット 1 か所がある状態にします。「発表で見せる順番」から各画面へ移動できます。終わったら「すべてのデータを削除する」で最初の状態に戻ります

### ホーム画面に追加（PWA）

- iPhone：Safari で開き、共有ボタン →「ホーム画面に追加」
- Android：Chrome のメニュー →「アプリをインストール」（または「ホーム画面に追加」）

アイコン付きで、アドレス欄の無い全画面で開きます。

## 開発環境で動かす

Node.js 22.22 以上が必要です。

```powershell
cd frontend
npm install
npm run dev
```

表示された URL（通常は http://localhost:5173 ）をブラウザで開きます。歩数のセンサーは HTTPS か localhost でしか使えないため、スマートフォンで試すときは公開版（Vercel）を使ってください。

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | 型チェックと本番ビルド |
| `npm run lint` | oxlint による静的解析 |
| `npm test` | Vitest による単体テスト |

### 公開（Vercel）

`main` に push すると自動で公開されます。設定はリポジトリ直下の `vercel.json`（Root Directory を `frontend` にしたプロジェクトは `frontend/vercel.json`）にあります。ビルドでは `frontend` をビルドしたあと、`backend/scripts/build-vercel.mjs` が画面と AI の API（Vercel Functions）をまとめて `.vercel/output` に置きます（[Build Output API](https://vercel.com/docs/build-output-api)）。

公開版の AI 散策クエストは、Vercel の環境変数（サーバー側）に置いた Bedrock の API キーで Bedrock を呼びます（A）。AWS の設定ができる場合は、Vercel の OIDC 連携で AWS の IAM ロールを一時的に引き受ける方式（B、長期のキーを置かない）にも切り替えられます。**GitHub には API キーを置きません。** 設定手順は [docs/vercel-ai-setup.md](docs/vercel-ai-setup.md) にあります。設定していない Vercel のプロジェクトやプレビューでは、AI の API は無効になり、従来のブラウザ内の提案に自動で切り替わります。

### AI 散策クエスト（backend）

冒険画面の「AIクエスト」タブは、`backend/`（Node.js）の API を通して Amazon Bedrock を呼びます。ブラウザからは Bedrock を直接呼ばず、API キーは backend だけが持ちます。

```powershell
# 1つ目のターミナル：AI サーバー（http://127.0.0.1:8787）
cd backend
npm install
copy .env.example .env   # 初回だけ。既定は AI_PROVIDER=mock（Bedrock を呼ばない）
npm run dev

# 2つ目のターミナル：画面（/api を AI サーバーへ中継する）
cd frontend
npm run dev
```

- Bedrock に接続するときは、`backend/.env` の `AI_PROVIDER=bedrock` と `AWS_BEARER_TOKEN_BEDROCK` を設定する。`frontend` の `.env` や `VITE_` で始まる変数には絶対に書かない
- モデルは `BEDROCK_MODEL_ID`（`jp.amazon.nova-2-lite-v1:0` / `jp.anthropic.claude-haiku-5-5`）で切り替える
- 利用制限：1 人 1 日 5 回（`AI_QUEST_USER_DAILY_LIMIT`、最大 10。日本時間で日付が変わると戻る）、アプリ全体の 1 日の上限、同時実行数、タイムアウト、`maxTokens`、同じ条件の結果は 10 分キャッシュ
- ローカル開発では利用者を接続元（このPC）で数えるため、全員で 5 回を共有する。公開版（Vercel）では、サーバーが発行した匿名の ID（Cookie）ごとに数える。API キーの方式（A）では回数を実行環境ごとのメモリで数えるため目安になり、OIDC の方式（B）では DynamoDB に保存して正確に数える
- AI の API がない・未設定の環境（GitHub Pages、AI を設定していない Vercel のプロジェクトなど）では、従来のブラウザ内モックの画面を出す
- テスト：`cd backend` → `npm test`（Bedrock には接続せず、偽の応答で確かめる）

### モックについて

- データはブラウザの localStorage に保存します（ゲームのデータは `ewq.mock.v1`、センサーの歩数は `ewq.motion.v1`）。マイページの「すべてのデータを削除する」で消えます
- 保存データが壊れていても起動します。壊れた項目は初期値に戻し、読めないデータは `ewq.mock.v1.broken` に退避します
- URL に `?mockError` を付けると、通信エラー時の表示を確認できます
- 歩数の取得元は `src/api/stepProviders/` の `StepDataProvider` で差し替えられます（Web は `DeviceMotionStepProvider`）

## フォルダ構成

```
.kiro/specs/ehime-walk-quest/  要件・設計・タスク
docs/                          根拠資料、フェーズ2 の設計
frontend/                      React + TypeScript + Vite + Tailwind CSS
  public/                      アイコン、PWA のマニフェスト
  src/api/                     API インターフェースとモック実装（歩数の取得元は stepProviders/）
  src/domain/                  ゲーム規則（コイン・ガチャ・日付・チェックイン・ミッション・称号・クエスト）
  src/data/                    スポット・アイテムのマスタ
  src/features/                画面の部品（歩数計・地図・ガチャ・クエストなど）
  src/pages/                   画面
backend/                       AI 散策クエストの API（ローカル開発サーバーと Vercel Functions で共通）
  src/vercel/                  Vercel Functions の入り口
  src/aws/                     公開版の AWS 接続（OIDC の一時的な認証情報、AWS SDK）
  scripts/build-vercel.mjs     Vercel に配置する形（.vercel/output）を作る
vercel.json                    Vercel の公開設定
```

## セキュリティ

AWS の認証情報や API キーはコミットしないでください。`VITE_` で始まる環境変数は公開ファイルに埋め込まれるため、秘密情報には使えません（Bedrock のキーはサーバー側で扱います）。
