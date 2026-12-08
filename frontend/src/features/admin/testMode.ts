// 管理者のテスト用の操作を、ふつうの画面に出すか（管理者ツールの「テスト用の操作を画面に出す」）。
// 出すのは、管理者のアカウントで、この端末でオンにしたときだけ。ふつうの利用者の画面には、テスト用の操作は出ない
import { api, type DemoTools } from '../../api'

const KEY = 'ewq.admin.testMode'

export function isTestModeOn(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** 切り替えたら画面を読み直す（各画面は読み込むときに一度だけ見るため） */
export function setTestMode(on: boolean): void {
  try {
    if (on) globalThis.localStorage?.setItem(KEY, '1')
    else globalThis.localStorage?.removeItem(KEY)
  } catch {
    // 保存できない環境では切り替えられない
  }
}

/** 画面に出すテスト用の操作。管理者でない・オフのときは null（そのときは操作のボタンを出さない） */
export function testTools(): DemoTools | null {
  return api.admin && isTestModeOn() ? api.demo : null
}
