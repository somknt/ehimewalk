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
  // グローバル：地球（フレンド・ランキング）
  globe: icon(['..XXXX..', '.XX..XX.', 'X.X..X.X', 'XXXXXXXX', 'X.X..X.X', 'XXXXXXXX', '.XX..XX.', '..XXXX..']),
  // 設定：歯車
  settings: icon(['..X..X..', '.XXXXXX.', 'XXX..XXX', '.X....X.', '.X....X.', 'XXX..XXX', '.XXXXXX.', '..X..X..']),
} as const

export type NavIconName = keyof typeof NAV_ICONS

/** 8 × 8 のみかん（みかんポイント・スポットの段階：小 1 個・中 2 個・大 3 個） */
export const MIKAN_ART: PixelLayer = {
  rows: ['....GG..', '..OGGO..', '.OmmmmO.', 'OmwmmmMO', 'OmmmmmMO', 'OmmmmMMO', '.OMMMMO.', '..OOOO..'],
  palette: { O: '#8a4a05', m: '#f9a61f', M: '#d97f00', w: '#ffe8c2', G: '#3b8f3f' },
}
