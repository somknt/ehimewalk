// 地図や図鑑に置く、スポットのドット絵のオブジェクト（12 × 12）。スポットのタグから種類を決める。
import type { PixelLayer } from '../../components/PixelArt'
import type { TouristSpot } from '../../domain/types'

export const SPOT_OBJECT_SIZE = 12

/** 地図のこの拡大率から中スポット、小スポットを出す（SpotMap と、小スポットを読み込む冒険の画面で使う） */
export const MEDIUM_MIN_ZOOM = 11
export const SMALL_SPOT_MIN_ZOOM = 14

const OUTLINE = '#3d2b1f'

const OBJECTS = {
  castle: {
    label: 'お城',
    layer: {
      rows: [
        '....Y..Y....',
        '...KKKKKK...',
        '..KKKKKKKK..',
        '....WBBW....',
        '.KKKKKKKKKK.',
        'KKKKKKKKKKKK',
        '..WWBWWBWW..',
        '..WWWWWWWW..',
        '..WWWBBWWW..',
        '.SSSSSSSSSS.',
        'SSSSSSSSSSSS',
        'SSSSSSSSSSSS',
      ],
      palette: { K: '#3a3f58', W: '#f5f0e6', B: OUTLINE, S: '#9a8f86', Y: '#e9b949' },
    },
  },
  onsen: {
    label: '温泉',
    layer: {
      rows: [
        '..V...V...V.',
        '.V...V...V..',
        '..V...V...V.',
        '.V...V...V..',
        '............',
        '.OOOOOOOOOO.',
        'OAAAAAAAAAAO',
        'OAaAAAAAAAAO',
        'OAAAAAAAAAAO',
        '.OAAAAAAAAO.',
        '..OOOOOOOO..',
        '............',
      ],
      palette: { V: '#e0565b', O: OUTLINE, A: '#4cc3d9', a: '#cdf2f9' },
    },
  },
  seaview: {
    label: '海の絶景',
    layer: {
      rows: [
        '............',
        '....YYYY....',
        '...YYYYYY...',
        '..YYYYYYYY..',
        '..YYYYYYYY..',
        'HHHHHHHHHHHH',
        'AAAAAAAAAAAA',
        'AaaAAAAAaaAA',
        'AAAAAaaAAAAA',
        'AAAAAAAAAAAA',
        'PPPPPPPPPPPP',
        'OOOOOOOOOOOO',
      ],
      palette: { Y: '#f39800', H: '#f7c873', A: '#2aa5bd', a: '#cdf2f9', P: '#9a8f86', O: OUTLINE },
    },
  },
  landmark: {
    label: 'スポット',
    layer: {
      rows: [
        '...BRRRRR...',
        '...BRRRRRR..',
        '...BRRRRRRR.',
        '...BRRRRRR..',
        '...BRRRRR...',
        '...B........',
        '...B........',
        '...B........',
        '...B........',
        '..GGGGG.....',
        '.GGGGGGG....',
        '............',
      ],
      palette: { B: OUTLINE, R: '#f39800', G: '#4caf50' },
    },
  },
  temple: {
    label: 'お寺',
    layer: {
      rows: [
        '.....YY.....',
        '....KKKK....',
        '..KKKKKKKK..',
        'KKKKKKKKKKKK',
        '..RRWWWWRR..',
        '..RRWBBWRR..',
        '..RRWBBWRR..',
        '..RRWBBWRR..',
        '..RRWBBWRR..',
        '.SSSSSSSSSS.',
        'SSSSSSSSSSSS',
        '............',
      ],
      palette: { Y: '#e9b949', K: '#3a3f58', R: '#c8453b', W: '#f5f0e6', B: OUTLINE, S: '#9a8f86' },
    },
  },
  building: {
    label: '建物',
    layer: {
      rows: [
        '.....RR.....',
        '....RRRR....',
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..WWWWWWWW..',
        '..WAWWWWAW..',
        '..WWWWWWWW..',
        '..WAWWWWAW..',
        '..WWWBBWWW..',
        '..WWWBBWWW..',
        '.SSSSSSSSSS.',
        'SSSSSSSSSSSS',
      ],
      palette: { R: '#2aa5bd', W: '#f5f0e6', A: '#4cc3d9', B: OUTLINE, S: '#9a8f86' },
    },
  },
} satisfies Record<string, { label: string; layer: PixelLayer }>

/** 小スポット（近くのお店）のドット絵 */
export const SHOP_OBJECT: PixelLayer = {
  rows: [
    '............',
    'GWGWGWGWGWGW',
    'GWGWGWGWGWGW',
    '.OOOOOOOOOO.',
    '.OAAOOOOAAO.',
    '.OAAOWWOAAO.',
    '.OOOOWWOOOO.',
    '.OOOOWWOOOO.',
    'SSSSSSSSSSSS',
    '............',
    '............',
    '............',
  ],
  palette: { G: '#4caf50', W: '#ffffff', O: '#f5f0e6', A: '#4cc3d9', S: '#9a8f86' },
}

/** 大スポットのピンの上の王冠（9 × 6） */
export const CROWN_MARK: PixelLayer = {
  rows: ['Y...Y...Y', 'YO.YOY.OY', 'YYYYYYYYY', 'YRYYBYYRY', 'YYYYYYYYY', 'OOOOOOOOO'],
  palette: { Y: '#f2c14e', O: OUTLINE, R: '#c0504d', B: '#2a7fd4' },
}
/** 中スポットのピンの上の星（7 × 7） */
export const STAR_MARK: PixelLayer = {
  rows: ['...W...', '..WWW..', 'WWWWWWW', '.WWWWW.', '..WWW..', '.WW.WW.', 'W.....W'],
  palette: { W: '#ffffff' },
}

export type SpotObjectKind = keyof typeof OBJECTS

export function spotObjectKind(spot: TouristSpot): SpotObjectKind {
  if (spot.tags.includes('城')) return 'castle'
  if (spot.tags.includes('温泉')) return 'onsen'
  if (spot.tags.includes('寺')) return 'temple'
  if (spot.tags.includes('海')) return 'seaview'
  if (spot.kind === 'culture') return 'building'
  return 'landmark'
}

export function spotObject(spot: TouristSpot): { label: string; layer: PixelLayer } {
  return OBJECTS[spotObjectKind(spot)]
}
