import { odometerDigits } from '@ispa-tech/element-core'
import { DURATIONS, ODOMETER_CELL, ODOMETER_COLUMN, ODOMETER_SEPARATOR, ODOMETER_STRIP } from './classes.ts'

function column(doc: Document, duration: string): HTMLElement {
  const el = doc.createElement('span')
  el.className = ODOMETER_COLUMN
  el.dataset.part = 'digit-column'
  const strip = doc.createElement('span')
  strip.className = `${ODOMETER_STRIP} ${DURATIONS[duration] ?? DURATIONS.base}`
  for (let n = 0; n < 10; n++) {
    const cell = doc.createElement('span')
    cell.className = ODOMETER_CELL
    cell.textContent = String(n)
    strip.append(cell)
  }
  el.append(strip)
  return el
}

function separator(doc: Document, char: string): HTMLElement {
  const el = doc.createElement('span')
  el.className = ODOMETER_SEPARATOR
  el.textContent = char
  return el
}

/**
 * Draw `formatted` in `host` as odometer columns: one strip of 0..9 per digit, moved by the `--d` property.
 * Columns are matched from the right and kept in place, so the units column stays the units column when the
 * number grows, and only a column whose digit changed has a new offset to roll to. A kept column is never
 * detached: a node taken out of the document and put back would lose its running transition.
 */
export function renderOdometer(host: HTMLElement, formatted: string, duration = 'base'): void {
  const doc = host.ownerDocument
  // First call: whatever the server rendered (plain text) makes room for the columns.
  if (Array.from(host.children).some((child) => !(child as HTMLElement).dataset.key)) host.textContent = ''
  if (!host.children.length) host.textContent = ''
  const kids = Array.from(host.children) as HTMLElement[]
  const chars = odometerDigits(formatted)
  for (let place = 1; place <= chars.length; place++) {
    const c = chars[chars.length - place]!
    const key = c.digit === null ? `s${c.char}` : 'd'
    const existing = kids[kids.length - place]
    let el = existing
    if (!el || el.dataset.key !== key) {
      el = c.digit === null ? separator(doc, c.char) : column(doc, duration)
      el.dataset.key = key
      if (existing) existing.replaceWith(el)
      else host.prepend(el)
    }
    if (c.digit !== null) (el.firstElementChild as HTMLElement).style.setProperty('--d', String(c.digit))
  }
  for (const extra of kids.slice(0, Math.max(0, kids.length - chars.length))) extra.remove()
}
