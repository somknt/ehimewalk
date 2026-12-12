// デモモード：テスト用の操作（歩数・コインの追加、現地にいるものとしてのチェックインなど）を、ふつうの画面に出すか。
// 使えるのは、管理者かテスト用のアカウントだけ。ふつうの利用者の画面には、テスト用の操作は出ない（サーバーも確かめる）
// 切り替えはこの端末だけ。まだ切り替えていなければ、公開版では管理者・テスト用のアカウントはオン（お試し版はオフ）
import { api, type DemoTools } from '../../api'

const KEY = 'ewq.admin.testMode'

export function isTestModeOn(): boolean {
  try {
    const value = globalThis.localStorage?.getItem(KEY)
    if (value === '1') return true
    if (value === '0') return false
  } catch {
    // 読めない環境では、まだ切り替えていないものとする
  }
  return api.mode === 'supabase' && api.demo !== null
}

/** 切り替えたら画面を読み直す（各画面は読み込むときに一度だけ見るため） */
export function setTestMode(on: boolean): void {
  try {
    globalThis.localStorage?.setItem(KEY, on ? '1' : '0')
  } catch {
    // 保存できない環境では切り替えられない
  }
}

/** この端末のデモモードの切り替えを、最初の状態に戻す（データの削除・テスト用のアカウントをやめたとき） */
export function clearTestMode(): void {
  try {
    globalThis.localStorage?.removeItem(KEY)
  } catch {
    // 消せない環境では何もしない
  }
}

/**
 * 画面に出すテスト用の操作。管理者・テスト用のアカウントでない、またはデモモードがオフのときは null（そのときは操作のボタンを出さない）。
 * api.demo は、管理者とテスト用のアカウント（名前とユーザー名が demo / デモ）のときだけある
 */
export function testTools(): DemoTools | null {
  return api.demo && isTestModeOn() ? api.demo : null
}

/** 管理者ではないが、テスト用の操作は使えるアカウント（テスト用のアカウント） */
export function isTesterOnly(): boolean {
  return api.demo !== null && api.admin === null
}

/** デモの操作（コイン・歩数の追加など）がまとまっている画面 */
export function demoPanelPath(): string {
  return api.admin ? '/admin?tab=test' : '/admin'
}
