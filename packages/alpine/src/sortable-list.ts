import { sortableIdle, sortableKeys, startPointerSort, type SortableNote, type SortableState } from '@ispa-tech/element-core'

/** The announcements, with `{label}`, `{position}` and `{total}` in them. Missing ones use the English text. */
export type SortableListOptions = Partial<Record<SortableNote, string>>

const FALLBACKS: Record<SortableNote, string> = {
  picked: '{label} picked up, position {position} of {total}.',
  moved: '{label}, position {position} of {total}.',
  dropped: '{label} dropped at position {position} of {total}.',
  cancelled: 'Move cancelled. {label} is back at position {position}.',
}

/**
 * `x-data="ispaSortableList({ picked, moved, dropped, cancelled })"` on the root of a `<x-ispa::sortable-list>`: a `[data-part="list"]` of `li`
 * rows, each with `data-key`, `data-label`, a `[data-part="handle"]` button and, in a form, a hidden `name[]` input; and
 * a `[data-part="live"]` region. The handle works from the keyboard (Space or Enter picks up and drops, the arrows,
 * Home and End move, Escape puts back, Tab drops) and with a pointer. The script moves the `li` itself, so the hidden
 * inputs follow the visible order and a plain form post sends it. The focus stays on the handle of the moved row. The
 * root raises `ispa-sortable-list-change` once per drop that changed the order, with `{ from, to, order }` (`order` is
 * the `data-key` of every row).
 */
export function ispaSortableList(options: SortableListOptions = {}) {
  let root: HTMLElement | null = null
  let state: SortableState = sortableIdle()
  let held: HTMLElement | null = null
  const list = () => root?.querySelector<HTMLElement>('[data-part="list"]') ?? null
  const rows = () => [...(list()?.children ?? [])].filter((el): el is HTMLElement => el instanceof HTMLElement)
  const handleOf = (row: HTMLElement | undefined | null) => row?.querySelector<HTMLElement>('[data-part="handle"]') ?? null
  const order = () => rows().map((row) => row.dataset.key ?? '')

  function say(note: SortableNote, row: HTMLElement | undefined, position: number) {
    const live = root?.querySelector('[data-part="live"]')
    if (!live) return
    live.textContent = (options[note] || FALLBACKS[note])
      .replaceAll('{label}', row?.dataset.label ?? '')
      .replaceAll('{position}', String(position))
      .replaceAll('{total}', String(rows().length))
  }
  // Moving an element in the DOM drops its focus, so the handle of the moved row takes it back.
  function place(row: HTMLElement, to: number) {
    const parent = list()
    if (!parent) return
    parent.insertBefore(row, rows().filter((r) => r !== row)[to] ?? null)
    handleOf(row)?.focus()
  }
  const mark = (row: HTMLElement | null, on: boolean) => {
    if (!row) return
    handleOf(row)?.setAttribute('aria-pressed', on ? 'true' : 'false')
    if (on) row.dataset.held = 'true'
    else delete row.dataset.held
  }
  const changed = (from: number, to: number) => root?.dispatchEvent(new CustomEvent('ispa-sortable-list-change', { detail: { from, to, order: order() }, bubbles: true }))

  function onKeydown(event: KeyboardEvent) {
    const handle = (event.target as HTMLElement).closest<HTMLElement>('[data-part="handle"]')
    const row = handle?.closest<HTMLElement>('li')
    if (!handle || !row || event.altKey || event.ctrlKey || event.metaKey) return
    const before = state
    const step = sortableKeys(before, event.key, rows().length, rows().indexOf(row))
    if (step.handled) event.preventDefault()
    if (!step.note) return
    const current = before.held ? held : row
    if (current && before.held && step.state.held && step.state.index !== before.index) place(current, step.state.index)
    if (current && step.note === 'cancelled') place(current, before.from)
    state = step.state
    if (step.note === 'picked') {
      held = row
      mark(row, true)
    } else if (step.note !== 'moved') {
      mark(held, false)
    }
    say(step.note, current ?? row, step.note === 'cancelled' ? before.from + 1 : step.state.index + 1)
    if (step.note !== 'moved' && step.note !== 'picked') held = null
    if (step.commit) changed(step.commit.from, step.commit.to)
  }

  function onPointerdown(event: PointerEvent) {
    const handle = (event.target as HTMLElement).closest<HTMLElement>('[data-part="handle"]')
    const row = handle?.closest<HTMLElement>('li')
    const parent = list()
    if (!handle || !row || !parent || handle.hasAttribute('disabled')) return
    if (state.held) {
      mark(held, false)
      held = null
      state = sortableIdle()
    }
    event.preventDefault()
    handle.focus()
    say('picked', row, rows().indexOf(row) + 1)
    const stop = startPointerSort({
      list: parent,
      item: row,
      handle,
      event,
      onEnd: (result) => {
        if (!result) return say('cancelled', row, rows().indexOf(row) + 1)
        place(row, result.to)
        say('dropped', row, result.to + 1)
        changed(result.from, result.to)
      },
    })
    if (!stop) say('cancelled', row, rows().indexOf(row) + 1)
  }

  return {
    init(this: { $el: HTMLElement }) {
      root = this.$el
      root.addEventListener('keydown', onKeydown)
      root.addEventListener('pointerdown', onPointerdown)
    },
    destroy() {
      root?.removeEventListener('keydown', onKeydown)
      root?.removeEventListener('pointerdown', onPointerdown)
    },
  }
}
