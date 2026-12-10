// 歩数計連携の説明で使う部品（番号つきの手順・うまくいかないとき）
import type { ReactNode } from 'react'

export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-mikan-400 font-pixel" aria-hidden="true">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">
          <span className="sr-only">手順{n}：</span>
          {title}
        </h3>
        <div className="mt-1 space-y-2 text-sm">{children}</div>
      </div>
    </li>
  )
}

export function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="rounded-lg bg-cream px-3 py-2">
      <summary className="cursor-pointer font-bold">{q}</summary>
      <div className="mt-2 space-y-1 text-sm">{children}</div>
    </details>
  )
}

/** 注意の小さな枠（「この説明は iPhone 向けです」など） */
export function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border-2 border-seto-600 bg-seto-50 px-3 py-2 text-sm">{children}</p>
}
