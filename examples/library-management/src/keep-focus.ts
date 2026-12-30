/**
 * After a change the control that had the focus may be gone: the focus then goes to `target`, and only then. When the control
 * leaves just after a dialog has closed, the dialog puts the focus on what stands around it, such as the table: that is no control either.
 */
export const keepFocus = (target: () => HTMLElement | null | undefined) =>
  setTimeout(() => {
    const at = document.activeElement as HTMLElement | null
    if (at && at !== document.body && at.tabIndex >= 0) return
    const element = target()
    // A whole list is taller than the window: showing its focus must not move the page.
    element?.focus({ preventScroll: element.tabIndex < 0 })
  })

/**
 * The control to go on with after a record of a table changed: the same button of the record, or of the record that
 * took its place. `action` is the first word of the button's name. A button for another width is not visible.
 */
export function rowButton(list: HTMLElement | null | undefined, record: { id: string; index: number }, action: string) {
  const rows = [...(list?.querySelectorAll<HTMLElement>('tr[data-row-key]') ?? [])]
  const row = rows.find((r) => r.dataset.rowKey === record.id) ?? rows[Math.min(record.index, rows.length - 1)]
  const buttons = [...(row?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? [])].filter((b) => b.checkVisibility())
  return buttons.find((b) => b.getAttribute('aria-label')?.startsWith(`${action} `)) ?? buttons.at(-1)
}
