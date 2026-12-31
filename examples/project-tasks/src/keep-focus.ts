import { useEffect, useRef, type RefObject } from 'react'

/** After a change the control that had the focus may be gone: the focus then goes to `target`, and only then. */
export const keepFocus = (target: () => HTMLElement | null | undefined) =>
  setTimeout(() => {
    const at = document.activeElement as HTMLElement | null
    if (at && at !== document.body && at.tabIndex >= 0) return
    const element = target()
    // A whole list is taller than the window: showing its focus must not move the page.
    element?.focus({ preventScroll: element.tabIndex < 0 })
  })

/**
 * A record that changed can move to another column or page, or leave the list. `follow(id, control)` remembers it; when `data`
 * has come again, the focus goes to the same control of the record, or of the one that took its place, or to the list. A
 * control has `data-control` with its name and stands in an element with `data-record`.
 */
export function useFollowFocus(region: RefObject<HTMLElement | null>, data: unknown) {
  const last = useRef<{ id: string; index: number; control: string }>(undefined)
  const controls = (name: string) => [...(region.current?.querySelectorAll<HTMLElement>(`[data-control="${name}"]:enabled`) ?? [])].filter((element) => element.checkVisibility())
  const isOf = (id: string) => (element: HTMLElement) => element.closest<HTMLElement>('[data-record]')?.dataset.record === id
  useEffect(() => {
    const record = last.current
    last.current = undefined
    if (!record) return
    keepFocus(() => {
      const all = controls(record.control)
      return all.find(isOf(record.id)) ?? all[Math.min(record.index, all.length - 1)] ?? region.current
    })
  }, [data])
  return (id: string, control: string) => {
    last.current = { id, index: Math.max(0, controls(control).findIndex(isOf(id))), control }
  }
}
