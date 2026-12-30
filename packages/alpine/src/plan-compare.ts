import { isTouched, onRestored } from '@ispa-tech/element-core'

export type PlanCompareOptions = {
  /** Start with the rows that are equal for every plan hidden. */
  differencesOnly?: boolean
  /** Start seat count; `null` when the page has no calculator. */
  seats?: number | null
}

/**
 * `x-data="ispaPlanCompare({ differencesOnly, seats })"` on the root of a `<x-ispa::plan-compare>`; the root holds
 * `data-locale` and `data-currency`. The server writes every row (`tr[data-part="row"]` with `data-same`, and
 * `tr[data-part="group"]` heading rows) so without JavaScript all of them show. `setDifferences(checked)` hides
 * the rows that are equal for every plan and a heading with no visible row after it. `setSeats(value)` raises the
 * seat count (at least 1; junk is ignored) and rewrites each `td[data-part="total"]` as
 * `data-price + data-seat-price × seats` (an empty `data-price` keeps its text). Changes raise `ispa-plan-compare`
 * with `{ differencesOnly, seats }`.
 */
export function ispaPlanCompare(options: PlanCompareOptions = {}) {
  let root: HTMLElement | null = null
  let stop = () => {}
  const state = { differencesOnly: options.differencesOnly === true, seats: options.seats ?? (null as number | null) }

  function money(value: number): string {
    const locale = root?.dataset.locale || undefined
    const currency = root?.dataset.currency || 'USD'
    try {
      // A whole price has no decimals, any other price has both: $29, $29.50.
      const whole = Number.isInteger(Math.round(value * 100) / 100)
      return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(value)
    } catch {
      return new Intl.NumberFormat(locale).format(value)
    }
  }
  function applyRows() {
    if (!root) return
    const rows = [...root.querySelectorAll<HTMLElement>('tr[data-part="row"], tr[data-part="group"]')]
    let group: HTMLElement | null = null
    let shown = 0
    const closeGroup = () => {
      if (group) group.hidden = shown === 0
    }
    for (const row of rows) {
      if (row.dataset.part === 'group') {
        closeGroup()
        group = row
        shown = 0
        continue
      }
      // A row with no group does not belong to the heading above it.
      if (row.dataset.ungrouped === 'true') {
        closeGroup()
        group = null
      }
      row.hidden = state.differencesOnly && row.dataset.same === 'true'
      if (!row.hidden) shown++
    }
    closeGroup()
  }
  function applyTotals() {
    if (!root || state.seats === null) return
    for (const cell of root.querySelectorAll<HTMLElement>('[data-part="total"]')) {
      if (cell.dataset.price === undefined || cell.dataset.price === '') continue
      const price = Number(cell.dataset.price)
      const seat = Number(cell.dataset.seatPrice || 0)
      cell.textContent = money((Number.isFinite(price) ? price : 0) + (Number.isFinite(seat) ? seat : 0) * state.seats)
    }
  }
  function announce() {
    root?.dispatchEvent(new CustomEvent('ispa-plan-compare', { detail: { differencesOnly: state.differencesOnly, seats: state.seats }, bubbles: true }))
  }

  return {
    init(this: { $el: HTMLElement }) {
      const el = (root = this.$el)
      // What is in the fields counts: a browser that opens the page again puts it back and sends no event.
      const read = () => {
        const box = el.querySelector<HTMLInputElement>('input[type="checkbox"]')
        const seats = Number.parseInt(el.querySelector<HTMLInputElement>('input[type="number"]')?.value ?? '', 10)
        const moved = Number.isFinite(seats) && Math.max(1, seats) !== state.seats
        if (box && box.checked !== box.defaultChecked) state.differencesOnly = box.checked
        if (moved) state.seats = Math.max(1, seats)
        applyRows()
        if (moved) applyTotals()
      }
      if ([...el.querySelectorAll('input')].some(isTouched)) read()
      else applyRows()
      stop = onRestored(el, read)
    },
    destroy: () => stop(),
    setDifferences(checked: boolean) {
      state.differencesOnly = checked === true
      applyRows()
      announce()
    },
    setSeats(raw: string | number) {
      const n = Number.parseInt(String(raw), 10)
      if (!Number.isFinite(n)) return
      state.seats = Math.max(1, n)
      applyTotals()
      announce()
    },
  }
}
