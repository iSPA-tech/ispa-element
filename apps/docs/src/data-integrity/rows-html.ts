import './styles.ts'
import { ROWS } from './books.ts'
import { number, select, switched } from './html-parts.ts'

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Rows">
      <p><button type="submit">Save</button> <button type="button" data-last-first>Last first</button> <button type="button" data-remove-first>Remove first</button></p>
      <div data-rows>${ROWS.map(
        (row, i) => `<div><input type="hidden" name="rows[${i}][id]" value="${row.id}">${number(`rows[${i}][copies]`, String(row.copies), `Copies ${row.id}`)}${select(`rows[${i}][shelf]`, row.shelf!, `Shelf ${row.id}`)}${switched(`rows[${i}][lent]`, row.lent, `Lent ${row.id}`)}</div>`,
      ).join('')}</div>
    </form>`
  void import('./rows-move.ts')
}
