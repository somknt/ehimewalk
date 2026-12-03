import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** 小さなへたと葉（みかんの枠の上の真ん中に付ける） */
function TinyCalyx({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 16" className={`pointer-events-none absolute left-1/2 h-3.5 w-6 -translate-x-1/2 ${className}`} aria-hidden="true">
      <path d="M15 8 C 18 2, 23 1, 27 3 C 24 7, 19 9, 15 8 Z" fill="#4caf50" stroke="var(--color-ink)" strokeWidth={1.6} strokeLinejoin="round" />
      <polygon
        points="12,1.5 14.4,6.2 19.8,6.8 15.6,9.4 17,14 12,11.4 7,14 8.4,9.4 4.2,6.8 9.6,6.2"
        fill="#3b8f3f"
        stroke="var(--color-ink)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** みかんの皮の色 */
const PEEL = 'linear-gradient(135deg, #ffbb47 0%, #f39800 60%, #e07f00 100%)'

/** みかんの枠の丸（皮の色の輪＋へた）。中にアイコン */
function MikanRing({ children }: { children: ReactNode }) {
  return (
    <span
      className="relative inline-flex size-[3.1rem] rounded-full border-[3px] border-ink p-[4px] [@media(max-height:700px)]:size-[2.6rem] [@media(max-height:700px)]:p-[3px]"
      style={{ backgroundImage: PEEL }}
    >
      <TinyCalyx className="-top-2" />
      <span className="flex size-full items-center justify-center rounded-full border-2 border-ink bg-cream text-mikan-700">{children}</span>
    </span>
  )
}

/** みかんの枠のアイコンと、名前・値（消費カロリー・移動距離・時間） */
export function MikanStat({ icon, label, value, unit }: { icon: ReactNode; label: string; value: string; unit: string }) {
  return (
    <div className="flex flex-col items-center pt-1.5 text-center">
      <MikanRing>{icon}</MikanRing>
      <p className="mt-1 text-xs font-bold text-ink-soft">{label}</p>
      <p className="leading-none whitespace-nowrap">
        <span className="font-pixel text-2xl">{value}</span>
        <span className="ml-0.5 text-sm font-bold">{unit}</span>
      </p>
    </div>
  )
}

/** みかんの枠の横長のボタン（グラフへ） */
export function MikanLinkButton({ to, tour, children }: { to: string; tour?: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      data-tour={tour}
      className="relative flex min-h-12 items-center justify-center gap-2 rounded-full border-[3px] border-ink px-4 font-pixel text-lg text-white [@media(max-height:700px)]:min-h-10 [@media(max-height:700px)]:text-base shadow-[0_4px_0_0_var(--color-ink)] [text-shadow:1px_1px_0_var(--color-ink)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)]"
      style={{ backgroundImage: PEEL }}
    >
      <TinyCalyx className="-top-2.5" />
      {children}
    </Link>
  )
}

const ICON = 'size-6'
const INK = 'var(--color-ink)'

export function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" className={ICON} aria-hidden="true">
      <path d="M12 2 C 13 7, 19 9, 19 15 A 7 7 0 0 1 5 15 C 5 11, 8 10, 8 6 C 10 8, 11 9, 11.5 11 C 13 9, 13 5, 12 2 Z" fill="#f39800" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M12 13 C 13.5 15, 15 16, 15 18 A 3 3 0 0 1 9 18 C 9 16, 11 15, 12 13 Z" fill="#ffd27a" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  )
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className={ICON} aria-hidden="true">
      <path d="M3 20 L8 17 L13 20 L21 16" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 2 A 5.5 5.5 0 0 1 17.5 7.5 C 17.5 11.5, 12 16, 12 16 C 12 16, 6.5 11.5, 6.5 7.5 A 5.5 5.5 0 0 1 12 2 Z" fill="#f39800" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={12} cy={7.5} r={2} fill="#fff" stroke={INK} strokeWidth={1.2} />
    </svg>
  )
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className={ICON} aria-hidden="true">
      <circle cx={12} cy={12.5} r={8.5} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <path d="M12 7.5 V12.5 L15.5 14.5" fill="none" stroke="#d97f00" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 2.5 H14.5" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  )
}

/** グラフのアイコン（白い棒グラフ） */
export function GraphIcon() {
  return (
    <svg viewBox="0 0 24 20" className="h-6 w-7" aria-hidden="true">
      <path d="M2 18 H22" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M2 18 H22" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
      {[
        [4, 11],
        [9.5, 6],
        [15, 9],
        [20, 2],
      ].map(([x, top]) => (
        <rect key={x} x={x - 2} y={top} width={4} height={16 - top} rx={1} fill="#fff" stroke={INK} strokeWidth={1.4} />
      ))}
    </svg>
  )
}
