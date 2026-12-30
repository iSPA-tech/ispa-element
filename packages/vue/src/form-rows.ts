import { getValue, nameKey, type NameSegment } from '@ispa-tech/element-core'
import { toRaw } from 'vue'

/** The lists on the way to some fields, each by the name of the list, with the rows that it held at one moment. */
export type Rows = Map<string, unknown[]>

/** The rows of now. */
export function rowsOf(model: unknown, names: NameSegment[][]): Rows {
  const rows: Rows = new Map()
  for (const name of names)
    name.forEach((_, i) => {
      const [path, key] = [name.slice(0, i), nameKey(name.slice(0, i))]
      if (rows.has(key)) return
      const list = getValue(model, path)
      if (Array.isArray(list)) rows.set(key, list.map((row) => toRaw(row)))
    })
  return rows
}

/**
 * The name `is` leads through the same rows now as `was` did before. The value of a field does not tell: two rows can hold the same one, and a
 * field whose `:key` is the index stays when its row goes. A page can also replace its rows by copies at an edit. So a row that is another
 * object is still taken for the same one, unless it was elsewhere in the list, the old one is elsewhere now, or, at the same index, the list
 * has another length.
 */
export function sameRows(before: Rows, was: NameSegment[], now: Rows, is: NameSegment[]): boolean {
  return was.every((segment, i) => {
    const old = before.get(nameKey(was.slice(0, i)))
    if (!old) return true
    const list = now.get(nameKey(is.slice(0, i)))
    if (!list) return false
    const [row, other] = [old[Number(segment)], list[Number(is[i])]]
    // Plain values have nothing but their content, which the form compares.
    if (row === other || !row || typeof row !== 'object') return true
    if (old.includes(other) || list.includes(row)) return false
    return String(segment) !== String(is[i]) || old.length === list.length
  })
}

/** The texts, numbers and switches that the model holds itself, such as the id of its record. */
export function plainValues(model: object | undefined): Record<string, unknown> {
  const plain: Record<string, unknown> = {}
  for (const key of Object.keys(model ?? {})) {
    try {
      const value = (model as Record<string, unknown>)[key]
      if (value === null || typeof value !== 'object') plain[key] = value
    } catch {
      // A getter that throws tells nothing.
    }
  }
  return plain
}
