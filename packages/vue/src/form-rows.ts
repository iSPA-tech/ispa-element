import { getValue, nameKey, type NameSegment } from '@ispa-tech/element-core'
import { toRaw } from 'vue'

/** The objects on the way to some fields at one moment, each by its name, the model by an empty one: its `id`, and the rows of a list. */
export type Rows = Map<string, { id: unknown; list?: unknown[] }>

/** The `id` of a record, the only thing by which the form can tell two records of equal values. */
function idOf(record: object): unknown {
  try {
    return (record as { id?: unknown }).id
  } catch {
    return undefined
  }
}

/** The `id` of this row tells it from the others: rows that are not saved yet often share one, such as `null`, `0` or an empty text. */
function tells(row: unknown, list: unknown[]): boolean {
  const id = row && typeof row === 'object' ? idOf(row) : undefined
  return !!id && list.filter((one) => one && typeof one === 'object' && Object.is(idOf(one), id)).length === 1
}

/** The objects on the way to these fields now. */
export function rowsOf(model: unknown, names: NameSegment[][]): Rows {
  const rows: Rows = new Map()
  for (const name of names)
    name.forEach((_, i) => {
      const [path, key] = [name.slice(0, i), nameKey(name.slice(0, i))]
      if (rows.has(key)) return
      const at = getValue(model, path)
      if (at && typeof at === 'object') rows.set(key, { id: idOf(at), list: Array.isArray(at) ? at.map((row) => toRaw(row)) : undefined })
    })
  return rows
}

/**
 * The name `is` leads through the same records and rows now as `was` did before. The value of a field does not tell: two of them can hold the
 * same one, and an item can be used again for another row or another name. Only the index of a row can differ in the two names.
 *
 * An object with another `id` is another record. A page can replace its rows by copies at an edit, so a row without an `id` that is another
 * object is still taken for the same one, unless it was elsewhere in the list, the old one is elsewhere now, or, at the same index, the list has
 * another length. `exact`: it is taken for another one.
 */
export function sameRows(before: Rows, was: NameSegment[], now: Rows, is: NameSegment[], exact = false): boolean {
  if (was.length !== is.length) return false
  return was.every((segment, i) => {
    const [old, at] = [before.get(nameKey(was.slice(0, i))), now.get(nameKey(is.slice(0, i)))]
    if (!Object.is(old?.id, at?.id)) return false
    const moved = String(segment) !== String(is[i])
    if (!old?.list) return !moved
    if (!at?.list) return false
    const [row, other] = [old.list[Number(segment)], at.list[Number(is[i])]]
    // Plain values have nothing but their content, which the form compares.
    if (row === other || !row || typeof row !== 'object') return true
    // The next step compares the two ids.
    if (tells(row, old.list) && tells(other, at.list)) return true
    if (exact || old.list.includes(other) || at.list.includes(row)) return false
    return moved || old.list.length === at.list.length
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
