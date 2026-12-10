import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useSwipe } from '../hooks/useSwipe'

export interface TabItem<T extends string> {
  id: T
  label: ReactNode
}

interface TabsProps<T extends string> {
  label: string
  tabs: readonly TabItem<T>[]
  active: T
  onChange: (id: T) => void
  children: ReactNode
  /** 操作ガイドの目印。タブの並びに tour、各タブに「tour-タブのid」を付ける */
  tour?: string
  /** 中身を左右にスワイプしても切り替える（スマホで縦に長くしないため、ページを横に並べる） */
  swipeable?: boolean
}

/** WAI-ARIA のタブ。左右キーでも切り替えられる。swipeable なら、中身の左右のスワイプでも */
export function Tabs<T extends string>({ label, tabs, active, onChange, children, tour, swipeable = false }: TabsProps<T>) {
  const baseId = useId()
  const indexOf = (id: T) => tabs.findIndex((tab) => tab.id === id)
  // 切り替えた向き（中身を、その向きからすべり込ませる）。前に出していたタブと比べて決める
  const [shown, setShown] = useState<{ id: T; dir: 'next' | 'prev' | null }>({ id: active, dir: null })
  if (shown.id !== active) setShown({ id: active, dir: indexOf(active) > indexOf(shown.id) ? 'next' : 'prev' })
  const swipe = useSwipe((direction) => {
    const next = tabs[indexOf(active) + (direction === 'next' ? 1 : -1)]
    if (!next) return false
    onChange(next.id)
    return true
  })

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const index = tabs.findIndex((tab) => tab.id === active)
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
    onChange(next.id)
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus()
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        data-tour={tour}
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const selected = tab.id === active
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              data-tour={tour ? `${tour}-${tab.id}` : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={onKeyDown}
              // タブが 4 つ以上のときは、幅 360px の端末でも 1 行に収まるよう文字を小さくする
              className={`min-h-12 rounded-xl border-[3px] border-ink px-1 leading-tight font-bold ${
                tabs.length >= 4 ? 'text-sm sm:text-base' : ''
              } ${
                selected ? 'bg-mikan-500 text-white shadow-[0_4px_0_0_var(--color-ink)]' : 'bg-white text-ink-soft'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        className="mt-4"
        {...(swipeable ? { ...swipe, 'data-swipe-tabs': '' } : {})}
      >
        {swipeable && shown.dir ? (
          <div key={active} className={shown.dir === 'next' ? 'tab-slide-next' : 'tab-slide-prev'}>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  )
}
