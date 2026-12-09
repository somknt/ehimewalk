import { useCallback, useEffect, useId, useRef, useState } from 'react'

/**
 * タップで開く小さなウィンドウ（説明・フレンドIDなど）。
 * ウィンドウの外を押す・Esc キーで閉じる。閉じたら、開いたボタンにフォーカスを戻す
 */
export function usePopover() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) close(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, close])

  return {
    open,
    close,
    /** ウィンドウとボタンを囲む要素に付ける（この外を押すと閉じる） */
    rootRef,
    /** 開くボタンに付ける（閉じたらここにフォーカスを戻す） */
    triggerRef,
    triggerProps: {
      type: 'button' as const,
      'aria-expanded': open,
      'aria-controls': panelId,
      onClick: () => setOpen((value) => !value),
    },
    panelProps: { id: panelId },
  }
}
