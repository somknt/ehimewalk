import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** 小さなみかんのへた（ボタンの上の真ん中） */
function TinyCalyx() {
  return (
    <svg viewBox="0 0 28 16" className="absolute -top-2.5 left-1/2 h-4 w-7 -translate-x-1/2" aria-hidden="true">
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

const PEEL = 'radial-gradient(circle at 36% 30%, #ffcf6e 0%, #f9a61f 55%, #e07f00 100%)'

/** みかんの形の丸（中に値やアイコン）と、下の名前 */
function MikanFace({ children, label, sub }: { children: ReactNode; label: string; sub?: string }) {
  return (
    <>
      <span
        className="relative flex size-[4.1rem] items-center justify-center rounded-full border-[3px] border-ink text-white shadow-[0_3px_0_0_var(--color-ink)] min-[420px]:size-[4.6rem] md:size-[4.1rem] lg:size-[4.6rem]"
        style={{ backgroundImage: PEEL }}
      >
        <TinyCalyx />
        <span className="flex flex-col items-center leading-none [text-shadow:1px_1px_0_var(--color-ink)]">{children}</span>
      </span>
      <span className="mt-1.5 text-center text-xs leading-tight font-bold">
        {label}
        {sub && <span className="block font-normal text-ink-soft">{sub}</span>}
      </span>
    </>
  )
}

/** みかんのボタン（押すと別の画面へ） */
export function MikanLinkButton({ to, label, sub, tour, children }: { to: string; label: string; sub?: string; tour?: string; children: ReactNode }) {
  return (
    <Link to={to} data-tour={tour} className="group flex flex-col items-center pt-2.5 active:translate-y-0.5">
      <MikanFace label={label} sub={sub}>
        {children}
      </MikanFace>
    </Link>
  )
}

/** みかんの形の表示（押せない。値を見せるだけ） */
export function MikanStat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <div className="flex flex-col items-center pt-2.5">
      <MikanFace label={label}>
        <span className="font-pixel text-lg min-[420px]:text-xl">{value}</span>
        <span className="mt-0.5 text-[11px] font-bold">{unit}</span>
      </MikanFace>
    </div>
  )
}

/** グラフのアイコン（白い棒グラフ） */
export function GraphIcon() {
  return (
    <svg viewBox="0 0 24 20" className="h-7 w-8" aria-hidden="true">
      <path d="M2 18 H22" stroke="var(--color-ink)" strokeWidth={3} strokeLinecap="round" />
      <path d="M2 18 H22" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
      {[
        [4, 11],
        [9.5, 6],
        [15, 9],
        [20, 2],
      ].map(([x, top]) => (
        <rect key={x} x={x - 2} y={top} width={4} height={16 - top} rx={1} fill="#fff" stroke="var(--color-ink)" strokeWidth={1.4} />
      ))}
    </svg>
  )
}
