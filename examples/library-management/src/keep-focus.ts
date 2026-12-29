/** After a change the control that had the focus may be gone: the focus then goes to `fallback`, and only then. */
export const keepFocus = (fallback: () => HTMLElement | null | undefined) =>
  setTimeout(() => {
    if (document.activeElement === document.body) fallback()?.focus()
  })
