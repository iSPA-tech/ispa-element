/**
 * The rows of a descriptions table with `column` columns: an item that does not fit starts a new row, and the last item of a row fills
 * it. `spanOf` gives the number of columns an item asks for; 1 or anything that is no number counts as not asked.
 */
export function descriptionRows<T>(items: readonly T[], column: number, spanOf: (item: T) => number | undefined): Array<Array<{ item: T; span: number }>> {
  const rows: Array<Array<{ item: T; span: number }>> = []
  let row: Array<{ item: T; span: number }> = []
  let rest = column
  items.forEach((item, index) => {
    const given = Number(spanOf(item))
    // A span of 1 is the default, so it counts as not set: the last item still fills its row.
    const asked = given > 1 ? given : undefined
    const last = index === items.length - 1
    if (!last && (asked ?? 1) < rest) {
      rest -= asked ?? 1
      row.push({ item, span: asked ?? 1 })
      return
    }
    const span = asked ?? (last ? rest : 1)
    row.push({ item, span: Math.min(span, rest) })
    rows.push(row)
    row = []
    rest = column
  })
  return rows
}
