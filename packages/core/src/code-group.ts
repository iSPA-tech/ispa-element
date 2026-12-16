const PREFIX = 'ispa.code-block.'

/** The window event a block raises when its tab changes, so the other blocks of the group follow. */
export const CODE_GROUP_EVENT = 'ispa-code-block-group'

/** The label of the tab chosen last for `group`, or null. Blocked or damaged storage reads as nothing chosen. */
export function readCodeTab(group: string): string | null {
  try {
    return localStorage.getItem(PREFIX + group)
  } catch {
    return null
  }
}

/** Remember `label` for `group` and tell the other blocks of the group. `source` is the sender, so it can ignore its own call. */
export function chooseCodeTab(group: string, label: string, source?: object): void {
  try {
    localStorage.setItem(PREFIX + group, label)
  } catch {
    // Blocked or full: the choice still reaches the blocks that are on the page now.
  }
  window.dispatchEvent(new CustomEvent(CODE_GROUP_EVENT, { detail: { group, label, source } }))
}

/**
 * Call `onChange(label)` when another block of `group` on the page chooses a tab, and when another tab or window
 * changes the stored choice (the `storage` event). A call from `self` is ignored. Returns the cleanup.
 */
export function watchCodeTab(group: string, onChange: (label: string) => void, self?: object): () => void {
  const onGroup = (event: Event) => {
    const detail = (event as CustomEvent<{ group: string; label: string; source?: object }>).detail
    if (detail?.group === group && detail.source !== self) onChange(detail.label)
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === PREFIX + group && event.newValue !== null) onChange(event.newValue)
  }
  window.addEventListener(CODE_GROUP_EVENT, onGroup)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CODE_GROUP_EVENT, onGroup)
    window.removeEventListener('storage', onStorage)
  }
}
