import { useBalance } from '../hooks/useBalance'
import { PixelArt, type PixelLayer } from './PixelArt'

/** 8 × 8 のコインのアイコン */
const COIN_ICON: PixelLayer = {
  rows: ['..OOOO..', '.OYYYYO.', 'OYYyyYYO', 'OYyYYYYO', 'OYyYYYYO', 'OYYyyYYO', '.OYYYYO.', '..OOOO..'],
  palette: { O: '#8a4a05', Y: '#ffd27a', y: '#d97f00' },
}

/** 8 × 8 のみかんのアイコン（みかんポイント） */
const MIKAN_ICON: PixelLayer = {
  rows: ['....GG..', '..OGGO..', '.OmmmmO.', 'OmwmmmMO', 'OmmmmmMO', 'OmmmmMMO', '.OMMMMO.', '..OOOO..'],
  palette: { O: '#8a4a05', m: '#f9a61f', M: '#d97f00', w: '#ffe8c2', G: '#3b8f3f' },
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return <PixelArt width={8} height={8} layers={[COIN_ICON]} style={{ width: size, height: size }} />
}

export function MikanIcon({ size = 20 }: { size?: number }) {
  return <PixelArt width={8} height={8} layers={[MIKAN_ICON]} style={{ width: size, height: size }} />
}

const BADGE =
  'flex min-h-10 shrink-0 items-center gap-1 rounded-full border-[3px] border-ink bg-white px-2 py-0.5 shadow-[0_2px_0_0_var(--color-ink)] min-[400px]:gap-1.5 min-[400px]:px-2.5'
/** 単位の文字は、狭い画面では隠す（アイコンと読み上げの名前で分かる） */
const UNIT = 'hidden text-xs font-bold text-ink-soft min-[420px]:inline'

/** ヘッダーに出す所持コイン。すべての画面で共通の残高ストアを参照する */
export function CoinBadge() {
  const state = useBalance()
  const value = state.status === 'loading' ? null : (state.balance?.balance ?? null)
  const text = value === null ? '—' : value.toLocaleString('ja-JP')
  const label = value === null ? '所持コインを読み込み中' : `所持コイン ${text}枚`

  return (
    <p className={BADGE} aria-label={label} aria-live="polite">
      <CoinIcon />
      <span className="font-pixel text-lg leading-none tabular-nums">{text}</span>
      <span className={UNIT}>コイン</span>
    </p>
  )
}

/** ヘッダーに出す所持みかんポイント（コインの左） */
export function MikanPointBadge() {
  const state = useBalance()
  const value = state.status === 'loading' ? null : (state.balance?.mikanPoints ?? null)
  const text = value === null ? '—' : value.toLocaleString('ja-JP')
  const label = value === null ? 'みかんポイントを読み込み中' : `みかんポイント ${text}`

  return (
    <p className={BADGE} aria-label={label} aria-live="polite" title="歩数でたまるみかんポイント（100歩で1）。限定アイテムと交換できます">
      <MikanIcon />
      <span className="font-pixel text-lg leading-none tabular-nums">{text}</span>
      <span className={UNIT}>pt</span>
    </p>
  )
}
