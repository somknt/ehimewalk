import type { ReactNode } from 'react'
import type { Rarity } from '../domain/types'
import { usePopover } from '../hooks/usePopover'

/** tour：操作ガイドで光らせるときの目印（data-tour） */
export function Card({ children, className = '', tour }: { children: ReactNode; className?: string; tour?: string }) {
  return (
    <section className={`rpg-card p-4 ${className}`} data-tour={tour}>
      {children}
    </section>
  )
}

export function CardTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="font-pixel text-lg">{children}</h2>
      {aside}
    </div>
  )
}

const BADGE_TONES = {
  mikan: 'bg-mikan-100 text-mikan-800 border-mikan-600',
  seto: 'bg-seto-100 text-seto-700 border-seto-600',
  leaf: 'bg-leaf-100 text-leaf-700 border-leaf-600',
  gray: 'bg-gray-100 text-gray-700 border-gray-500',
} as const

export function Badge({ children, tone = 'mikan' }: { children: ReactNode; tone?: keyof typeof BADGE_TONES }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border-2 px-2 py-0.5 text-xs font-bold ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  )
}

const RARITY_TONES: Record<Rarity, string> = {
  N: 'bg-gray-100 text-gray-800 border-gray-500',
  R: 'bg-seto-100 text-seto-700 border-seto-600',
  SR: 'bg-mikan-100 text-mikan-800 border-mikan-600',
  SSR: 'bg-yellow-100 text-yellow-900 border-yellow-600',
}

/** レア度の表示。色だけに頼らず、N / R / SR / SSR の文字も必ず出す */
export function RarityBadge({ rarity }: { rarity: Rarity }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border-2 px-1.5 font-pixel text-sm ${RARITY_TONES[rarity]}`}>
      {rarity}
    </span>
  )
}

/** 操作（ガチャ・装備など）が失敗したときの表示 */
export function ActionError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border-[3px] border-red-700 bg-red-50 px-3 py-2 font-bold text-red-800">
      {message}
    </p>
  )
}

/** 0〜1 の割合を表すバー。1 を超えた分は満タン表示にする */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-5 overflow-hidden rounded-full border-[3px] border-ink bg-mikan-50"
    >
      <div
        className={`h-full ${percent >= 100 ? 'bg-leaf-500' : 'bg-mikan-500'}`}
        style={{
          width: `${percent}%`,
          // ドット絵風の目盛り
          backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 10px, rgb(255 255 255 / 0.35) 10px 12px)',
        }}
      />
    </div>
  )
}

export function Stat({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <div className="rounded-xl border-2 border-ink/20 bg-cream p-3">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="font-pixel text-2xl leading-tight">
        {value}
        {unit && <span className="ml-1 text-base">{unit}</span>}
      </p>
      {note && <p className="mt-0.5 text-xs text-ink-soft">{note}</p>}
    </div>
  )
}

/**
 * ページの見出し。説明（lead）は、見出しをタップしたときだけ小さなウィンドウで出す（画面の上を広く使うため）
 */
export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  const { open: popoverOpen, rootRef: popoverRoot, triggerRef: popoverTrigger, triggerProps: popoverTriggerProps, panelProps: popoverPanelProps } = usePopover()
  if (!lead) {
    return (
      <div className="mb-4">
        <h1 className="font-pixel text-2xl">{children}</h1>
      </div>
    )
  }
  return (
    <div ref={popoverRoot} className="relative mb-4">
      <h1 className="font-pixel text-2xl">
        <button ref={popoverTrigger} {...popoverTriggerProps} className="inline-flex items-center gap-2 rounded-lg text-left">
          {children}
          <span
            aria-hidden="true"
            className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink font-sans text-sm font-bold ${
              popoverOpen ? 'bg-mikan-500 text-white' : 'bg-white text-ink-soft'
            }`}
          >
            ?
          </span>
          <span className="sr-only">（{popoverOpen ? '説明を閉じる' : 'このページの説明を見る'}）</span>
        </button>
      </h1>
      {popoverOpen && (
        <div
          {...popoverPanelProps}
          role="note"
          className="absolute top-full left-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border-[3px] border-ink bg-white p-3 text-sm leading-relaxed shadow-[0_4px_0_0_var(--color-ink)]"
        >
          {lead}
        </div>
      )}
    </div>
  )
}

/** まだ実装していない機能の案内。どのタスクで作るかを明示する */
export function ComingSoon({ items }: { items: { label: string; task: string }[] }) {
  return (
    <Card className="bg-mikan-50">
      <CardTitle aside={<Badge tone="gray">準備中</Badge>}>今後できること</CardTitle>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-start justify-between gap-3">
            <span>・{item.label}</span>
            <span className="shrink-0 text-sm text-ink-soft">{item.task}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">読み込み中です</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rpg-card h-32 animate-pulse bg-mikan-50 motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="border-red-700 bg-red-50">
      <div role="alert">
        <h2 className="font-pixel text-lg text-red-800">うまく読み込めませんでした</h2>
        <p className="mt-2">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rpg-button mt-4 w-full bg-white">
          もう一度読み込む
        </button>
      )}
    </Card>
  )
}
