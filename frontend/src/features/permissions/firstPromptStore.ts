// はじめての確認（FirstPermissionPrompt）を出し終えたかの記録（この端末に保存する）
const DONE_KEY = 'ewq.permissionPrompt.v1'

export function readFirstPromptDone(): boolean {
  try {
    return globalThis.localStorage?.getItem(DONE_KEY) === '1'
  } catch {
    return false
  }
}

export function writeFirstPromptDone(): void {
  try {
    globalThis.localStorage?.setItem(DONE_KEY, '1')
  } catch {
    // 保存できなくても、開いている間は出さない
  }
}

/** すべてのデータを削除したとき（もう一度聞く） */
export function resetFirstPermissionPrompt(): void {
  try {
    globalThis.localStorage?.removeItem(DONE_KEY)
  } catch {
    // 消せなくても続ける
  }
}
