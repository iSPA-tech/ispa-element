/** One use the codemod could not rewrite, and why. */
export type ReportRow = { file: string; line: number; tag: string; reason: string }

/** Text summary of a run, for the terminal: totals, then the rows grouped by reason. */
export function summarize(result: { files: number; changed: number; rewritten: number; report: ReportRow[] }): string {
  const lines = [`${result.files} file(s) read, ${result.changed} changed, ${result.rewritten} rewrite(s), ${result.report.length} left for a person.`]
  const byReason = new Map<string, number>()
  for (const row of result.report) {
    const key = `${row.tag}: ${row.reason}`
    byReason.set(key, (byReason.get(key) ?? 0) + 1)
  }
  for (const [reason, count] of [...byReason].sort((a, b) => b[1] - a[1])) lines.push(`  ${String(count).padStart(4)}  ${reason}`)
  return lines.join('\n')
}
