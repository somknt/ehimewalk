// ナビゲーション用の 8 × 8 ドットアイコン。X は currentColor（文字色）で塗る。
import type { PixelLayer } from './PixelArt'

const icon = (rows: string[]): PixelLayer => ({ rows, palette: { X: 'currentColor' } })

export const NAV_ICONS = {
  home: icon(['...XX...', '..XXXX..', '.XXXXXX.', 'XXXXXXXX', '.XXXXXX.', '.XX..XX.', '.XX..XX.', '.XX..XX.']),
  adventure: icon(['.XXXXX..', '.XXXXXXX', '.XXXXX..', '.X......', '.X......', '.X......', 'XXX.....', 'XXXXX...']),
  gacha: icon(['..XXXX..', '.X....X.', 'X......X', 'XXXXXXXX', 'XXXXXXXX', 'XXX..XXX', '.XXXXXX.', '..XXXX..']),
  friends: icon(['.XX..XX.', '.XX..XX.', '.XX..XX.', '........', 'XXXX.XXX', 'XXXX.XXX', 'XXXX.XXX', 'XXXX.XXX']),
  ranking: icon(['XXXXXXXX', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '...XX...', '..XXXX..', '.XXXXXX.']),
  mypage: icon(['..XXXX..', '..XXXX..', '..XXXX..', '...XX...', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX']),
  // クエスト：巻物（依頼書）に「！」
  quest: icon(['XXXXXXX.', 'X..X..XX', 'X..X..X.', 'X..X..X.', 'X.....X.', 'X..X..X.', 'XX.....X', '.XXXXXXX']),
  // 図鑑：開いた本
  zukan: icon(['.XX..XX.', 'X..XX..X', 'X.X..X.X', 'X..XX..X', 'X.X..X.X', 'X..XX..X', 'XXXXXXXX', '...XX...']),
  // 設定：歯車
  settings: icon(['..X..X..', '.XXXXXX.', 'XXX..XXX', '.X....X.', '.X....X.', 'XXX..XXX', '.XXXXXX.', '..X..X..']),
} as const

export type NavIconName = keyof typeof NAV_ICONS
