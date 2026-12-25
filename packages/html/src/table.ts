import { IspaElement } from './base.ts'

const BOX = 'input[type="checkbox"]'

/**
 * `<ispa-table>` around a table. A press on an `ispa-table__sort` button sorts the rows by its column: as text in the language of the page,
 * or as numbers with `data-sort="number"` on the header. A cell whose text is not its value has it in `data-value`. A page that sorts on
 * the server prevents the `ispa:sort` event, which has the `column` and the `order` in `detail`.
 * A checkbox in the header chooses all rows, and a chosen row has `aria-selected`. Event: `ispa:select`, with the chosen `rows`.
 */
export class IspaTable extends IspaElement {
  /** The rows of the body whose box is ticked. */
  get selected(): HTMLTableRowElement[] {
    return this.#rows().filter((row) => row.querySelector<HTMLInputElement>(BOX)?.checked)
  }

  #rows(): HTMLTableRowElement[] {
    return Array.from(this.querySelector('table')?.tBodies ?? []).flatMap((body) => Array.from(body.rows))
  }

  protected start(): (() => void) | undefined {
    const table = this.querySelector('table')
    if (!table) return
    const onClick = (event: Event) => {
      const head = event.target instanceof Element && event.target.closest('.ispa-table__sort') ? event.target.closest('th') : null
      if (head) this.#sort(table, head)
    }
    const onChange = (event: Event) => {
      const box = event.target
      if (!(box instanceof HTMLInputElement) || !box.matches(BOX)) return
      const all = box.closest('thead') !== null
      if (!all && box !== box.closest('tr')?.querySelector(BOX)) return
      if (all) for (const row of this.#rows()) for (const own of row.querySelectorAll<HTMLInputElement>(`${BOX}:enabled`)) if (own === row.querySelector(BOX)) own.checked = box.checked
      this.#mark(table)
      this.dispatchEvent(new CustomEvent('ispa:select', { bubbles: true, detail: { rows: this.selected } }))
    }
    this.#mark(table)
    this.addEventListener('click', onClick)
    this.addEventListener('change', onChange)
    return () => {
      this.removeEventListener('click', onClick)
      this.removeEventListener('change', onChange)
    }
  }

  #mark(table: HTMLTableElement): void {
    const rows = this.#rows().filter((row) => row.querySelector(BOX))
    if (!rows.length) return
    const chosen = this.selected
    for (const row of rows) row.setAttribute('aria-selected', String(chosen.includes(row)))
    const all = table.tHead?.querySelector<HTMLInputElement>(BOX)
    if (!all) return
    all.checked = chosen.length === rows.length
    all.indeterminate = chosen.length > 0 && !all.checked
  }

  #sort(table: HTMLTableElement, head: HTMLTableCellElement): void {
    // Up, down, and then the order the page gave.
    const now = head.getAttribute('aria-sort')
    const order = now === 'ascending' ? 'descending' : now === 'descending' ? 'none' : 'ascending'
    const column = head.cellIndex
    for (const other of head.parentElement!.children) if (other.hasAttribute('aria-sort')) other.setAttribute('aria-sort', other === head ? order : 'none')
    head.setAttribute('aria-sort', order)
    if (!this.dispatchEvent(new CustomEvent('ispa:sort', { bubbles: true, cancelable: true, detail: { column, order } }))) return
    const language = document.documentElement.lang || undefined
    const numbers = head.dataset.sort === 'number'
    const compare = new Intl.Collator(language, { numeric: true }).compare
    const valueOf = (row: HTMLTableRowElement) => {
      const cell = row.cells[column]
      return cell?.dataset.value ?? cell?.textContent?.trim() ?? ''
    }
    const from = this.#given
    for (const body of table.tBodies) {
      const rows = Array.from(body.rows)
      rows.forEach((row, i) => from.has(row) || from.set(row, i))
      if (order === 'none') rows.sort((a, b) => from.get(a)! - from.get(b)!)
      else {
        const sign = order === 'ascending' ? 1 : -1
        rows.sort((a, b) => sign * (numbers ? Number(valueOf(a)) - Number(valueOf(b)) || 0 : compare(valueOf(a), valueOf(b))))
      }
      body.append(...rows)
    }
  }

  /** Where each row stood before the first sort. */
  #given = new WeakMap<HTMLTableRowElement, number>()
}
