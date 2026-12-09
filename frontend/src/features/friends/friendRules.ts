import type { CheerReaction } from '../../api'

/** 応援は決まった種類だけ（自由文による嫌がらせを防ぐ） */
export const CHEERS: { id: CheerReaction; label: string }[] = [
  { id: 'nice', label: '👏 ナイス' },
  { id: 'fight', label: '💪 ファイト' },
  { id: 'thanks', label: '🙌 いっしょに歩こう' },
]

export const cheerLabel = (reaction: CheerReaction) => CHEERS.find((c) => c.id === reaction)?.label ?? reaction

/** 同じフレンドに 1 日に送れる応援の回数（サーバーが返さないとき＝020 より前のサーバーで使う） */
export const DEFAULT_CHEER_LIMIT = 3

/** ブロックの確認（相手には知らせないことも伝える） */
export function confirmBlock(name: string): boolean {
  return window.confirm(
    `${name}さんをブロックしますか？\nフレンドではなくなり、お互いに申請や応援を送れなくなります。ランキングにも出なくなります。相手には知らされません。`,
  )
}
