// iPhone のヘルスケアの歩数を、iPhone の「ショートカット」アプリで取り込む（supabase/migrations/014、docs/iphone-shortcut.md）。
// ショートカットは iPhone に最初から入っている無料のアプリ。アプリを閉じていた間の歩数も、ヘルスケアの記録から取り込める

/** 配るショートカットの名前（アプリから名前で呼び出すので、利用者は変えない） */
export const SHORTCUT_NAME = 'EhimeWalk歩数'

/**
 * ショートカットの配布用リンク（iCloud の共有リンク。https://www.icloud.com/shortcuts/…）。
 * 作り方は docs/iphone-shortcut.md。Vercel の環境変数 VITE_IOS_SHORTCUT_URL でも変えられる
 */
export const SHORTCUT_SHARE_URL: string =
  (import.meta.env.VITE_IOS_SHORTCUT_URL as string | undefined) || 'https://www.icloud.com/shortcuts/94c30a7e41ba419c8bf0692b4e6e254c'

/** 取り込みが終わったら戻る画面 */
export const IMPORT_PAGE_PATH = '/steps/iphone'

/** iPhone・iPad か（iPadOS の Safari は Mac と名乗るので、タッチの点の数でも見る） */
export function isIosDevice(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> | undefined = globalThis.navigator): boolean {
  if (!nav) return false
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
}

/** ホーム画面に追加したアプリとして開いているか（このときは Safari と保存場所が別なので、取り込み後に自動では戻さない） */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true
}

/**
 * ショートカットを動かす URL。合言葉をショートカットの入力として渡す。
 * returnBase があれば、終わったあと（成功・取り消し・失敗）にその画面へ戻す（x-callback-url）
 */
export function shortcutRunUrl(token: string, returnBase: string | null): string {
  const params = new URLSearchParams({ name: SHORTCUT_NAME, input: 'text', text: token })
  if (returnBase) {
    params.set('x-success', `${returnBase}${IMPORT_PAGE_PATH}?result=success`)
    params.set('x-cancel', `${returnBase}${IMPORT_PAGE_PATH}?result=cancel`)
    params.set('x-error', `${returnBase}${IMPORT_PAGE_PATH}?result=error`)
  }
  // URLSearchParams は空白を + にするが、ショートカットは %20 を期待するので直す
  return `shortcuts://x-callback-url/run-shortcut?${params.toString().replace(/\+/g, '%20')}`
}

/** 最後に取り込んでから、何日たったか（取り込んでいなければ null） */
export function daysSinceImport(lastImportedAt: string | null, now: Date = new Date()): number | null {
  if (!lastImportedAt) return null
  const at = Date.parse(lastImportedAt)
  if (Number.isNaN(at)) return null
  return Math.max(0, Math.floor((now.getTime() - at) / 86_400_000))
}

/** 取り込みのボタンを押してショートカットに移ったことの印（戻ってきたら結果を読み直す） */
export const PENDING_KEY = 'ewq.iosImport.pending'

/** この端末で一度でも取り込めたか（ホームのボタンを「設定」ではなく「取り込む」にする） */
const SETUP_DONE_KEY = 'ewq.iosImport.ready'

export function isShortcutSetupDone(): boolean {
  try {
    return globalThis.localStorage?.getItem(SETUP_DONE_KEY) === '1'
  } catch {
    return false
  }
}

export function markShortcutSetupDone(): void {
  try {
    globalThis.localStorage?.setItem(SETUP_DONE_KEY, '1')
  } catch {
    // 保存できなくても、次も設定の画面から取り込める
  }
}
