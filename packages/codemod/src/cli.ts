#!/usr/bin/env node
// In the workspace this runs as TypeScript through Node's built-in type stripping (Node >= 24); published, it is dist/cli.js.
import { globSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { inventorySource, loadRules, mergeInventories, rewriteSource, summarize, type ReportRow } from './index.ts'
import { isUpgradeCommand, runUpgradeCommand, UPGRADE_USAGE } from './upgrade/cli.ts'

const USAGE = `Usage:
  element-codemod inventory <paths or globs...> [--tag a-x,a-y] [--out file.json]
      Count every Ant Design Vue element: how often, and which attributes, events and slots it uses.
  element-codemod rewrite <paths or globs...> [--only a-x,message] [--dry-run] [--report file.json]
      Rewrite the elements and imports that the mappings cover. A use that has no mapping is left as it is and
      listed in the report as { file, line, tag, reason }.
  Options for both: --mappings <file>   read the mappings from another file
  A folder is read recursively (.vue, .js, .ts); node_modules, dist and test folders are skipped.

Versions of iSPA Element in a project:
${UPGRADE_USAGE}`

const SKIP_DIRS = new Set(['node_modules', 'dist', '__tests__', 'tests', 'mocks'])
const EXTENSIONS = new Set(['.vue', '.js', '.ts'])

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(full)
    } else if (EXTENSIONS.has(path.extname(entry.name)) && !/\.(spec|test|d)\./.test(entry.name)) yield full
  }
}

/** Files named by the arguments: a folder is walked, anything else is a glob. Sorted and unique. */
function collect(targets: string[]): string[] {
  const files = new Set<string>()
  for (const target of targets) {
    let isDir = false
    try {
      isDir = statSync(target).isDirectory()
    } catch {
      // Not a path that exists: treat it as a glob.
    }
    if (isDir) for (const file of walk(target)) files.add(file)
    else for (const file of globSync(target)) if (EXTENSIONS.has(path.extname(file))) files.add(file)
  }
  return [...files].sort()
}

function parseArgs(argv: string[]) {
  const targets: string[] = []
  const flags: Record<string, string | true> = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (!arg.startsWith('--')) targets.push(arg)
    else if (arg === '--dry-run') flags[arg] = true
    else flags[arg] = argv[++i] ?? ''
  }
  return { targets, flags }
}
const list = (value: string | true | undefined) => (typeof value === 'string' && value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined)

const [command, ...rest] = process.argv.slice(2)
const { targets, flags } = parseArgs(rest)
let code = 0

if (isUpgradeCommand(command)) {
  code = await runUpgradeCommand(command!, rest)
} else if ((command !== 'inventory' && command !== 'rewrite') || !targets.length) {
  console.error(USAGE)
  code = 2
} else {
  const files = collect(targets)
  if (!files.length) {
    console.error(`No files match ${targets.join(' ')}`)
    code = 1
  } else if (command === 'inventory') {
    const only = list(flags['--tag'])
    const inventory = mergeInventories(files.map((file) => inventorySource(readFileSync(file, 'utf8'), file, only)))
    const json = JSON.stringify(inventory, null, 2) + '\n'
    if (typeof flags['--out'] === 'string') {
      writeFileSync(flags['--out'], json)
      console.log(`${files.length} file(s) read, ${Object.keys(inventory).length} tag(s) written to ${flags['--out']}`)
    } else process.stdout.write(json)
  } else {
    const rules = loadRules(typeof flags['--mappings'] === 'string' ? flags['--mappings'] : undefined)
    const dryRun = flags['--dry-run'] === true
    const report: ReportRow[] = []
    let changed = 0
    let rewritten = 0
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      let result
      try {
        result = rewriteSource(source, file, rules, { only: list(flags['--only']) })
      } catch (error) {
        // One file that cannot be rewritten must not stop the run, and must not be half written.
        report.push({ file, line: 1, tag: '', reason: `the file was skipped: ${(error as Error).message}` })
        continue
      }
      report.push(...result.report)
      rewritten += result.rewritten
      if (result.code === source) continue
      changed++
      if (!dryRun) writeFileSync(file, result.code)
    }
    if (typeof flags['--report'] === 'string') writeFileSync(flags['--report'], JSON.stringify(report, null, 2) + '\n')
    console.log(`${dryRun ? 'Dry run: nothing was written. ' : ''}${summarize({ files: files.length, changed, rewritten, report })}`)
  }
}
// Not process.exit: output into a pipe would be cut off.
process.exitCode = code
