import type MagicString from 'magic-string'
import type { ReportRow } from './report.ts'
import type { Rules } from './rules.ts'

const ANTD_IMPORT = /import\s+\{([^}]*)\}\s+from\s+(['"])ant-design-vue\2(;?)/g
const ELEMENT_IMPORT = /import\s+\{([^}]*)\}\s+from\s+(['"])@ispa-tech\/element-vue\2/g
const TARGET = '@ispa-tech/element-vue'

// Members the element export of a name has beside the one its contract names: `Modal` also carries the
// one-button dialogs, with the ant-design-vue signatures.
const ALSO: Record<string, string[]> = { 'Modal.confirm': ['info', 'success', 'warning', 'error'] }

const lineAt = (source: string, offset: number) => source.slice(0, offset).split('\n').length

/** Members of `name` used in `text`, for example `Modal.info(` gives `info`; a use without a member gives ''. */
function membersUsed(text: string, name: string): Set<string> {
  const members = new Set<string>()
  for (const match of text.matchAll(new RegExp(`(?<![\\w$.])${name}\\b(?:\\s*\\.\\s*([A-Za-z_$][\\w$]*))?`, 'g'))) members.add(match[1] ?? '')
  return members
}

/**
 * Move the imperative APIs that the element package exports (`message`, `notification`, and `Modal` when it is
 * used only for `Modal.confirm`) from the `ant-design-vue` import to `@ispa-tech/element-vue`. Call sites do not
 * change: the signatures are the same. The other named imports stay where they are, in their formatting.
 *
 * `range` is the part of `source` that holds script code (the whole file for .js and .ts, a script block for .vue).
 * Returns the number of import statements changed.
 */
export function rewriteImports(
  ms: MagicString,
  source: string,
  range: { start: number; end: number },
  file: string,
  rules: Rules,
  only: string[] | undefined,
  report: ReportRow[],
): number {
  const text = source.slice(range.start, range.end)
  const apis = rules.apis.filter((api) => !only || only.includes(api.antd))
  if (!apis.length) return 0
  let changed = 0

  for (const match of text.matchAll(ANTD_IMPORT)) {
    const [statement, clause, quote, semicolon] = match as unknown as [string, string, string, string]
    const start = range.start + match.index
    const end = start + statement.length
    const tail = clause.match(/\s*$/)![0]
    const items = clause.slice(0, clause.length - tail.length).split(',')
    const trailingComma = items.length > 1 && items[items.length - 1]!.trim() === ''
    if (trailingComma) items.pop()

    // Uses of a name are looked for in the whole file (a .vue template may use it too), outside this statement.
    const elsewhere = source.slice(0, start) + source.slice(end)
    const kept: string[] = []
    const moved: string[] = []
    for (const item of items) {
      const spec = item.trim()
      const [imported, local = imported] = spec.replace(/^type\s+/, '').split(/\s+as\s+/) as [string, string?]
      const api = spec.startsWith('type ') ? undefined : apis.find((a) => a.name === imported)
      if (!api) {
        kept.push(item)
        continue
      }
      if (api.member) {
        const others = [...membersUsed(elsewhere, local!)].filter((member) => member !== api.member && !ALSO[api.antd]?.includes(member))
        if (others.length) {
          const uses = others.map((member) => (member ? `${local}.${member}` : local)).join(', ')
          report.push({ file, line: lineAt(source, start), tag: api.name, reason: `${api.name} is used beyond ${api.antd} (${uses}); the import stays` })
          kept.push(item)
          continue
        }
      }
      moved.push(spec)
    }
    if (!moved.length) continue
    changed++

    // An element import that is already in the file takes the names; otherwise a new statement follows the antd one.
    const existing = [...text.matchAll(ELEMENT_IMPORT)][0]
    let addition = ''
    if (existing) {
      const existingClause = existing[1]!
      const body = existingClause.replace(/,?\s*$/, '')
      const at = range.start + existing.index + existing[0].indexOf('{') + 1 + body.length
      ms.appendLeft(at, `, ${moved.join(', ')}`)
    } else {
      addition = `import { ${moved.join(', ')} } from ${quote}${TARGET}${quote}${semicolon}`
    }

    if (!kept.length) {
      // Nothing is left of the antd import. Its line goes too when the names went into an existing import.
      if (addition) ms.overwrite(start, end, addition)
      else ms.remove(start, source[end] === '\n' ? end + 1 : end)
      continue
    }
    const braceStart = start + statement.indexOf('{') + 1
    ms.overwrite(braceStart, braceStart + clause.length, kept.join(',') + (trailingComma ? ',' : '') + tail)
    if (addition) ms.appendRight(end, `\n${addition}`)
  }
  return changed
}
