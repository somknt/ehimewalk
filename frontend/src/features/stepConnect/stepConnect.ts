// 歩数計連携（iPhone・Android の歩数の取り込み）の設定値と判定
import { isAndroidApp } from '../../api/stepProviders/healthConnectStepProvider'
import { isIosDevice } from '../iphoneSteps/shortcut'

/** 歩数計連携の画面 */
export const STEP_CONNECT_PATH = '/steps/connect'

export type PhoneOs = 'iphone' | 'android'

/**
 * Android アプリ（APK）の配布用リンク。Vercel の環境変数 VITE_ANDROID_APK_URL で入れる。
 * 空のあいだは「準備中」と出す（2026-12-10 時点で、実機でまだ試していないため配っていない。docs/android-app.md）
 */
export const ANDROID_APK_URL: string = (import.meta.env.VITE_ANDROID_APK_URL as string | undefined) ?? ''

/** Android のスマホ（ブラウザ・アプリのどちらでも） */
export function isAndroidDevice(nav: Pick<Navigator, 'userAgent'> | undefined = globalThis.navigator): boolean {
  return isAndroidApp() || /Android/i.test(nav?.userAgent ?? '')
}

/** はじめに開く説明（URL の ?os= があればそれ。なければ使っているスマホ。パソコンは iPhone） */
export function initialOs(param: string | null): PhoneOs {
  if (param === 'iphone' || param === 'android') return param
  if (isIosDevice()) return 'iphone'
  return isAndroidDevice() ? 'android' : 'iphone'
}
