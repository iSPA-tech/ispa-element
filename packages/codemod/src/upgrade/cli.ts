/* The commands `check`, `upgrade`, `verify` and `undo` of element-codemod. Exit codes: 0 fine, 1 mismatch, 2 refused or failed. */
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { apply, askRegistry, dirtyProblem, installCommand, memberProblem, plan, readRecord, RECORD_DIR, RECOVER, undo, type Change } from './apply.ts'
import { analyse, currentVersion, notesBetween, SCHEMA_VERSION, shortName, type Problem } from './check.ts'
import { LOCKFILES, readProject, Refusal, type ReadProject } from './project.ts'
import { compareVersions, versionProblem } from './versions.ts'
import type { Note } from './notes.ts'

export const UPGRADE_USAGE = `  element-codemod check [dir] [--json] [--report file.json]
      Which iSPA Element packages a project declares and locks, at which versions, and what does not fit together.
  element-codemod upgrade [dir] --version YYYY.M.N [--dry-run] [--offline] [--allow-dirty] [--report file.json] [--json]
      Pin dependencies and devDependencies of the project and its workspaces to one version. Peer ranges, Composer and
      Flutter are only reported. No install is run and no lock file written: the command to run is printed.
  element-codemod verify [dir] [--json] [--report file.json]
      check, and also: exact pins, a lock file that fits them, and installed packages that fit the lock file.
  element-codemod undo [dir] [--json]
      Put back what the last upgrade changed, when nothing has changed those files since.
  [dir] is the folder of one project (default: the current one). Only it and its declared workspaces are written; the folders
  above it, up to the top of its repository, are read to see whether it is a workspace member.
  Exit codes: 0 fine, 1 mismatch found, 2 refused or failed.`

const FLAGS: Record<string, Record<string, 'switch' | 'value'>> = {
  check: { '--json': 'switch', '--report': 'value' },
  verify: { '--json': 'switch', '--report': 'value' },
  undo: { '--json': 'switch', '--report': 'value' },
  upgrade: {
    '--json': 'switch',
    '--report': 'value',
    '--version': 'value',
    '--dry-run': 'switch',
    '--offline': 'switch',
    '--allow-dirty': 'switch',
  },
}

export const isUpgradeCommand = (command: string | undefined) => command !== undefined && Object.hasOwn(FLAGS, command)

interface Result {
  schemaVersion: number
  tool: 'element-codemod'
  command: string
  status: 'ok' | 'mismatch' | 'refused' | 'failed'
  root: string
  error?: string
  packageManager?: string | null
  lockFiles?: string[]
  current?: string
  target?: string
  dryRun?: boolean
  dependencies?: unknown[]
  locked?: Record<string, string[]>
  overrides?: unknown[]
  catalogs?: unknown[]
  problems: Problem[]
  changes?: Change[]
  written?: string[]
  notes?: Note[]
  warnings: string[]
  commands: string[]
}

function parse(command: string, argv: string[]) {
  let dir: string | undefined
  const flags: Record<string, string | true> = {}
  for (let i = 0; i < argv.length; i++) {
    const [arg, attached] = argv[i]!.split(/=(.*)/s) as [string, string?]
    if (!arg.startsWith('-')) {
      if (dir !== undefined) throw new Refusal(`One folder at a time: ${dir} and ${arg}.`)
      dir = arg
      continue
    }
    // A flag that is misspelled must stop the command: `--dryrun` must never write.
    const type = FLAGS[command]![arg]
    if (!type) throw new Refusal(`${command} has no option ${arg}.`)
    // `--allow-dirty=false` must not count as `--allow-dirty`.
    if (type === 'switch' && attached !== undefined) throw new Refusal(`${arg} takes no value.`)
    const value = type === 'value' ? (attached ?? argv[++i]) : true
    if (value === undefined || (type === 'value' && (value === '' || String(value).startsWith('-')))) throw new Refusal(`${arg} needs a value.`)
    flags[arg] = value
  }
  return { dir: dir ?? '.', flags }
}

function describe(result: Result, project: ReadProject, problems: Problem[], analysis: ReturnType<typeof analyse>) {
  result.root = project.root
  result.packageManager = project.manager
  result.lockFiles = project.locks.map((l) => l.file)
  result.dependencies = analysis.dependencies
  result.locked = analysis.locked
  result.overrides = project.overrides
  result.catalogs = project.catalogs
  result.problems = problems
  result.current = currentVersion(analysis)
  result.warnings.push(...project.warnings)
  for (const d of analysis.dependencies)
    if (d.kind === 'protocol' || d.kind === 'other') result.warnings.push(`${d.file}: ${d.name} "${d.spec}" names no version number: left as it is.`)
  for (const o of project.overrides) result.warnings.push(`${o.file}: the override ${o.name} "${o.spec}" decides the version. It is not changed.`)
  for (const c of project.catalogs) result.warnings.push(`${c.file}: the catalog "${c.catalog}" sets ${c.name} to "${c.spec}". It is not changed.`)
  result.status = problems.length ? 'mismatch' : 'ok'
}

function check(result: Result, dir: string, strict: boolean) {
  const project = readProject(dir)
  const analysis = analyse(project, { strict })
  describe(result, project, analysis.problems, analysis)
  if (readRecord(project.root)?.state === 'pending') result.warnings.push(`An upgrade did not finish. ${RECOVER}`)
}

async function upgrade(result: Result, dir: string, flags: Record<string, string | true>) {
  const target = flags['--version']
  if (typeof target !== 'string') throw new Refusal('upgrade needs --version, for example --version 2027.1.1.')
  const wrong = versionProblem(target)
  if (wrong) throw new Refusal(wrong)
  const dryRun = flags['--dry-run'] === true
  result.target = target
  result.dryRun = dryRun

  const project = readProject(dir)
  result.root = project.root
  if (!project.declarations.length) throw new Refusal('No iSPA Element package is declared here or in its workspaces.')
  if (readRecord(project.root)?.state === 'pending') throw new Refusal(`An earlier upgrade did not finish. ${RECOVER}`)
  const member = memberProblem(project)
  if (member) throw new Refusal(member)

  const before = analyse(project)
  const changes = plan(before, target)
  const names = [...new Set(before.dependencies.filter((d) => d.ecosystem === 'npm' && d.kind !== 'protocol').map((d) => d.name))]
  if (flags['--offline'] === true) result.warnings.push(`--offline: nobody was asked whether ${target} exists.`)
  else {
    const { missing, unasked } = askRegistry(project.root, names, target)
    if (missing.length)
      throw new Refusal(`The registry has no ${target} of ${missing.join(', ')}. (A registry of the project's .npmrc is not asked: --offline skips this.)`)
    if (unasked) result.warnings.push(`Nobody confirmed that ${target} exists: the registry could not be asked. ${unasked}`)
  }
  // After the registry question, which can take long.
  const dirty = changes.length ? dirtyProblem(project) : null
  if (dirty) {
    if (dryRun) result.warnings.push(`Without --dry-run this would be refused. ${dirty}`)
    else if (flags['--allow-dirty'] !== true) throw new Refusal(`${dirty}\nCommit or stash first, or pass --allow-dirty.`)
    else result.warnings.push(`Running with --allow-dirty; the record for undo holds the files as they were. ${dirty}`)
  }

  // What the manifests will say, to report what stays behind.
  const planned = {
    ...project,
    declarations: project.declarations.map((d) =>
      changes.some((c) => c.file === d.file && c.section === d.section && c.name === d.name) ? { ...d, spec: target } : d,
    ),
  }
  describe(result, project, analyse(planned, { target }).problems, before)
  result.changes = changes
  result.notes = notesBetween(project.declarations, result.current, target)
  const down = changes.filter((c) => versionProblem(c.from) === null && compareVersions(target, c.from) < 0)
  for (const c of down) result.warnings.push(`${target} is lower than ${c.from} of ${c.name}: this is a downgrade.`)

  if (!dryRun) result.written = await apply(project, changes, target)

  if (before.dependencies.some((d) => d.ecosystem === 'npm')) result.commands.push(installCommand(project))
  for (const d of before.dependencies.filter((x) => x.spec !== target)) {
    if (d.ecosystem === 'composer') result.commands.push(`composer require ${d.name}:${target}${d.section === 'require-dev' ? ' --dev' : ''} --no-scripts   # in ${path.posix.dirname(d.file)}`)
    if (d.ecosystem === 'pub') result.commands.push(`Set ispa_element: ${target} in ${d.file}, then flutter pub get.`)
  }
}

function print(result: Result) {
  if (result.error) return console.error(`${result.command} ${result.status}: ${result.error}`)
  const lines: string[] = []
  if (result.dependencies) {
    lines.push(`${result.root} (${result.packageManager ?? 'package manager unknown'})`)
    if (!result.dependencies.length) lines.push('No iSPA Element package is declared.')
    for (const d of result.dependencies as ReturnType<typeof analyse>['dependencies'])
      lines.push(`  ${d.file}  ${d.section}  ${shortName(d.name)}  ${d.spec}${result.locked?.[d.name] ? `  (locked ${result.locked[d.name]!.join(', ')})` : ''}`)
  }
  if (result.changes) {
    lines.push(result.changes.length ? `${result.dryRun ? 'Would change' : 'Changed'}:` : 'No package.json needs a change.')
    for (const c of result.changes) lines.push(`  ${c.file}  ${c.section}  ${c.name}  ${c.from} -> ${c.to}`)
    if (result.dryRun) lines.push('Dry run: nothing was written.')
  }
  if (result.command === 'undo') lines.push('Put back:', ...(result.written ?? []).map((file) => `  ${file}`))
  const section = (title: string, items: string[]) => items.length && lines.push(title, ...items.map((item) => `  ${item}`))
  section('Problems:', result.problems.map((p) => p.message))
  section('Warnings:', result.warnings)
  section('To act on when you move:', (result.notes ?? []).map((n) => `${n.version} [${n.packages.join(', ')}] ${n.text}`))
  section('Next:', result.commands)
  if (result.command === 'check' || result.command === 'verify') lines.push(result.status === 'ok' ? 'Fine.' : `${result.problems.length} problem(s).`)
  console.log(lines.join('\n'))
}

const PROTECTED = new Set(['package.json', 'composer.json', 'composer.lock', 'pubspec.yaml', 'pubspec.lock', 'pnpm-workspace.yaml', ...Object.keys(LOCKFILES)])

/** A report goes to a new file, or over one that this tool wrote. */
function reportProblem(file: string): string | null {
  if (PROTECTED.has(path.basename(file).toLowerCase())) return 'that is the name of a manifest or a lock file.'
  if (file.split(path.sep).some((part) => part.toLowerCase() === RECORD_DIR)) return 'that folder holds the record for undo.'
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return null
  if (stat.isFile()) {
    try {
      const old = JSON.parse(readFileSync(file, 'utf8'))
      if (old?.tool === 'element-codemod' && old.schemaVersion) return null
    } catch {
      // Not a report.
    }
  }
  return 'it exists and is no report of this tool.'
}

export async function runUpgradeCommand(command: string, argv: string[]): Promise<number> {
  const result: Result = { schemaVersion: SCHEMA_VERSION, tool: 'element-codemod', command, status: 'ok', root: '', problems: [], warnings: [], commands: [] }
  let json = argv.includes('--json')
  let report: string | undefined
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(`Usage:\n${UPGRADE_USAGE}`)
    return 0
  }
  try {
    const { dir, flags } = parse(command, argv)
    result.root = path.resolve(dir)
    if (typeof flags['--report'] === 'string') {
      const file = path.resolve(flags['--report'])
      const why = reportProblem(file)
      if (why) throw new Refusal(`--report ${flags['--report']}: ${why}`)
      report = file
    }
    if (command === 'upgrade') await upgrade(result, dir, flags)
    else if (command === 'undo') {
      // Not through readProject for the files: undo has to work also when a manifest cannot be read.
      result.root = realpathSync(result.root)
      result.written = (await undo(result.root)).restored
      let install = 'your package manager'
      try {
        install = installCommand(readProject(result.root))
      } catch {
        // The files are back; only the hint is less exact.
      }
      result.commands.push(`${install}   # only if you installed after the upgrade: undo does not put the lock file back`)
    } else check(result, dir, command === 'verify')
  } catch (error) {
    result.status = error instanceof Refusal ? 'refused' : 'failed'
    result.error = (error as Error).message
  }
  const text = `${JSON.stringify(result, null, 2)}\n`
  if (report) {
    try {
      writeFileSync(report, text)
    } catch (error) {
      console.error(`The report could not be written: ${(error as Error).message}`)
      if (result.status === 'ok') result.status = 'failed'
    }
  }
  if (json) process.stdout.write(text)
  else print(result)
  return result.status === 'ok' ? 0 : result.status === 'mismatch' ? 1 : 2
}
