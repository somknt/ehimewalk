// 下のメニュー（グローバルの地球）のしるし：届いたフレンド申請の数と、まだ見ていない応援の数。
// アプリを開いたとき・ほかのアプリから戻ってきたときにサーバーに確かめる（AppLayout）。
// グローバルの画面でフレンドの情報を読み込んだときにも、その内容で置き換える
import { useSyncExternalStore } from 'react'
import { api, type FriendsData, type SocialBadge } from '../../api'

let badge: SocialBadge = { incomingRequests: 0, unseenCheers: 0 }
const listeners = new Set<() => void>()

export function setSocialBadge(next: SocialBadge) {
  if (next.incomingRequests === badge.incomingRequests && next.unseenCheers === badge.unseenCheers) return
  badge = { incomingRequests: next.incomingRequests, unseenCheers: next.unseenCheers }
  listeners.forEach((listener) => listener())
}

export function badgeFromFriends(data: FriendsData): SocialBadge {
  return { incomingRequests: data.incoming.length, unseenCheers: data.unseenCheers ?? 0 }
}

/** サーバーに確かめる。失敗しても画面は止めない（前のしるしのまま） */
export async function refreshSocialBadge(): Promise<void> {
  try {
    setSocialBadge(await api.getSocialBadge())
  } catch {
    // 通信の失敗や、サーバーがまだ 020 より前のときは何もしない
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSocialBadge(): SocialBadge {
  return useSyncExternalStore(subscribe, () => badge)
}

/** 読み上げ用の説明（しるしがなければ空） */
export function socialBadgeLabel(value: SocialBadge): string {
  const parts = [
    value.incomingRequests > 0 ? `フレンド申請${value.incomingRequests}件` : '',
    value.unseenCheers > 0 ? '新しい応援あり' : '',
  ].filter(Boolean)
  return parts.length > 0 ? `（${parts.join('・')}）` : ''
}
