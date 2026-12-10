# Android アプリ（ヘルスコネクトで歩数を読む）

Web 版の画面をそのまま Capacitor で包んで Android アプリにし、歩数を Android の「ヘルスコネクト（Health Connect）」から読む。アプリを閉じていた間の歩数も、開いたときに日ごとの合計で入る。

> **2026-12-08 時点で、Android の実機・エミュレーターではまだ試していない。** 仕組み（コード・設定）だけ作ってある。ビルドと実機の確認は下の「確かめること」を見る。

## 仕組み

| 場所 | 内容 |
|---|---|
| `frontend/capacitor.config.json` | アプリの ID `jp.ehimewalk.app`、名前 EhimeWalk、画面は `dist` |
| `frontend/android/` | Android のプロジェクト（`npx cap add android` で作ったもの） |
| `frontend/android/app/src/main/AndroidManifest.xml` | 権限は**歩数の読み取り（READ_STEPS）だけ**。プラグインが宣言するほかの健康データの権限は `tools:node="remove"` で外した |
| `frontend/android/app/src/main/res/values/strings.xml` | ヘルスコネクトの許可の画面から開くプライバシーポリシー：https://ehime-walk.vercel.app/privacy.html |
| `frontend/public/privacy.html` | プライバシーポリシー（ヘルスコネクトに必要。**内容はチームで確認すること**） |
| `frontend/src/api/stepProviders/healthConnectStepProvider.ts` | 歩数の取得元。許可があればヘルスコネクトの日ごとの合計（取得元 `health_connect`）、無ければ Web 版と同じ端末のセンサー |
| `frontend/src/api/index.ts` | Android アプリのときだけ、上の取得元を使う |
| `frontend/src/features/home/HomeControls.tsx` の `StepConnectChip`（Android アプリでは `AndroidHealthChip`） | ホームの「歩数を許可」（ヘルスコネクトの許可の画面を開く）。許可ずみなら「ヘルスコネクト」。ヘルスコネクトが無ければ「歩数計連携」 |
| `frontend/src/features/stepConnect/AndroidStepsGuide.tsx` | 「歩数計連携」の画面（`/steps/connect?os=android`）の Android の説明。アプリの中では、許可の状況と「歩数を許可する」も出す |
| `frontend/src/features/stepConnect/stepConnect.ts` の `ANDROID_APK_URL` | 説明の「Androidアプリをダウンロード」のリンク。Vercel の環境変数 `VITE_ANDROID_APK_URL` で入れる。**空のあいだは「準備中」**（実機で確かめてから配る） |
| `frontend/scripts/build-android.mjs` | `npm run build:android`：公開版の設定で画面を作り、`android/` に写す |

- プラグイン：`@capgo/capacitor-health`（HealthKit とヘルスコネクトの両方に対応。将来 iPhone もアプリにするときにそのまま使える）
- サーバー：いまの `sync_steps` に `health_connect` として送る（001 から取得元にある。同じ日は大きいほうを残す。ポイントは直近 7 日分）
- 費用：作るのも、APK を直接配るのも無料。Google Play で公開するときだけ登録料（1 回 25 ドル）

## ヘルスコネクトが歩数を記録する条件

- Android 14 以降：ヘルスコネクトは本体に入っている。どれかのアプリに歩数を読む許可を出すと、ヘルスコネクトがスマホのセンサーで歩数を記録し始める（[Android Developers](https://developer.android.com/health-and-fitness/health-connect/features/steps?hl=ja)）
- Android 9〜13：Google Play から「ヘルスコネクト」のアプリを入れる。歩数は、Google Fit・Samsung Health などのアプリが書き込んだものを読む
- Android 8 以下：ヘルスコネクトが使えないので、Web 版と同じ（アプリを開いている間だけ）

## ビルド（Windows でできる）

1. [Android Studio](https://developer.android.com/studio) を入れる（無料。Android SDK と Java も一緒に入る）
2. `frontend` で `npm run build:android`
3. `npx cap open android`（Android Studio で `frontend/android` が開く）
4. Android Studio の「Build」→「Build App Bundle(s) / APK(s)」→「Build APK(s)」
5. できた `app-debug.apk` を Android のスマホに送り、開いて入れる（「提供元不明のアプリ」の許可が要る）

**Vercel の設定（AI 散策クエストを使うため）**：アプリの中の画面は `https://localhost` から開くので、Vercel の環境変数 `ALLOWED_ORIGIN` に `https://localhost` を足す（例：`https://ehime-walk.vercel.app,https://localhost`）。足さないと、AI の提案だけが「このページからは利用できません」になる。

## 確かめること（実機で）

- [ ] ビルドが通るか（Capacitor 9：minSdk 26・compileSdk 37。Android Studio が SDK を入れるか聞いてくる）
- [ ] ホームに「歩数を許可」が出て、押すとヘルスコネクトの許可の画面が開くか。許可の画面に出るのが「歩数」だけか
- [ ] 許可の画面の「プライバシーポリシー」から privacy.html が開くか
- [ ] 許可したあと、ホームの今日の歩数が、ヘルスコネクトの今日の歩数と同じになるか
- [ ] アプリを閉じて歩いてから開くと、その分が増えるか
- [ ] AI 散策クエスト（`ALLOWED_ORIGIN` を足したあと）、地図、チェックインが Web 版と同じに動くか
- [ ] Web 版とは別のアカウントになる（アプリとブラウザでログインの保存場所が違う）。困るなら引き継ぎの方法を考える

## Google Play で公開するとき（あとで）

- 登録料 25 ドル（1 回だけ）。2023 年 11 月 13 日以降に作った個人のアカウントは、12 人以上で 14 日間のクローズドテストが要る（[Play Console ヘルプ](https://support.google.com/googleplay/android-developer/answer/14151465)）
- 「健康アプリの申告」とプライバシーポリシーが要る（[Play Console ヘルプ](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)）。読むのは歩数だけ、と説明する
