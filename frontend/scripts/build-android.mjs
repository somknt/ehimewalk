// Android アプリ用に画面を作り、android/ に写す（docs/android-app.md）。
//   node scripts/build-android.mjs        （frontend で実行。npm run build:android でも同じ）
// アプリの中の画面は https://localhost から開くので、Supabase と AI の API は公開版の場所を指定する。
// ここに書く値はすべて公開してよいもの（Web の画面にも入っている）。秘密のキーは書かない
import { execSync } from 'node:child_process'

const env = {
  ...process.env,
  VITE_API_MODE: process.env.VITE_API_MODE ?? 'supabase',
  VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ?? 'https://dwpiowkalajtryduoqaj.supabase.co',
  VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY ?? 'sb_publishable_8kV23RucEUzlcOpIaYGing_ahuxW45B',
  // AI 散策クエストの API（Vercel）。Vercel の ALLOWED_ORIGIN に https://localhost を足すこと
  VITE_AI_API_BASE_URL: process.env.VITE_AI_API_BASE_URL ?? 'https://ehime-walk.vercel.app',
}
if (env.VITE_SUPABASE_ANON_KEY.startsWith('sb_secret_')) throw new Error('秘密のキー（sb_secret_）はアプリに入れられません')

const run = (command) => execSync(command, { stdio: 'inherit', env })
run('npx tsc -b')
run('npx vite build')
run('npx cap sync android')
console.log('→ Android Studio で frontend/android を開いて、APK を作ってください（docs/android-app.md）')
