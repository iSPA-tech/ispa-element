/*
 * The only part that writes. It changes the version text in package.json files, lets the package manager write the lock file when asked
 * to, and keeps what it needs to put everything back: after a failure or an interrupt at once, later with `undo`.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, lstatSync, mkdirSync, readFileSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { setImmediate as tick } from 'node:timers/promises'
import type { Analysis } from './check.ts'
import {
  isElementName,
  LOCKFILES,
  Refusal,
  workspaceAbove,
  WORKSPACE_FILE,
  type ReadProject,
} from './project.ts'

export interface Change {
  file: string
  section: string
  name: string
  from: string
  to: string
}

export const RECORD_DIR = '.element-upgrade'
const RECORD = `${RECORD_DIR}/record.json`
const RECOVER = 'Run "element-codemod undo" to put the files back.'

// ---- Editing package.json

/** Where each string value of a JSON text stands, with the keys that lead to it. The text has been parsed already, so it is valid. */
function stringValues(text: string) {
  const values: { keys: string[]; start: number; end: number }[] = []
  const stack: { object: boolean; key: string; expectKey: boolean }[] = []
  for (const match of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]:,]|[^\s{}[\]:,"]+/g)) {
    const token = match[0]
    const top = stack.at(-1)
    if (token === '{' || token === '[') stack.push({ object: token === '{', key: '', expectKey: token === '{' })
    else if (token === '}' || token === ']') stack.pop()
    else if (token === ',' && top) top.expectKey = top.object
    else if (token[0] === '"' && top) {
      if (top.expectKey) {
        top.key = JSON.parse(token) as string
        top.expectKey = false
      } else values.push({ keys: stack.map((level) => level.key), start: match.index, end: match.index + token.length })
    }
  }
  return values
}

/** `text` with the version of each change replaced. Nothing else moves. */
export function editManifest(text: string, changes: Change[]): string {
  return stringValues(text)
    .reverse()
    .reduce((result, { keys, start, end }) => {
      const change = keys.length === 2 && changes.find((c) => c.section === keys[0] && c.name === keys[1])
      return change ? result.slice(0, start) + JSON.stringify(change.to) + result.slice(end) : result
    }, text)
}

/** Dependencies are pinned. A peer range is the author's claim, and an entry that names no number is left alone. */
export function plan({ dependencies }: Analysis, target: string): Change[] {
  return dependencies
    .filter((d) => d.ecosystem === 'npm' && d.section !== 'peerDependencies' && (d.kind === 'exact' || d.kind === 'range'))
    .filter((d) => d.spec !== target)
    .map((d) => ({ file: d.file, section: d.section, name: d.name, from: d.spec, to: target }))
}

// ---- Before anything changes

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

export function gitTop(root: string): string | null {
  try {
    return path.resolve(git(root, 'rev-parse', '--show-toplevel').trim())
  } catch {
    return null
  }
}

/** Why the files may not be changed now, or null. */
export function dirtyProblem(project: ReadProject): string | null {
  if (!gitTop(project.root)) return 'The folder is in no git repository, so a change cannot be reviewed or taken back with git.'
  const manifests = project.manifests.map((m) => m.file)
  // Also the lock files that are not there: one that was deleted and not committed is a change too.
  const files = [...manifests, ...Object.keys(LOCKFILES), WORKSPACE_FILE]
  const changed = git(project.root, 'status', '--porcelain', '--untracked-files=all', '--', ...files).trimEnd()
  if (changed) return `There are changes that are not committed:\n${changed}`
  // A file that git ignores shows no change, and has no earlier state in git either.
  const tracked = manifests.length ? git(project.root, 'ls-files', '--', ...manifests).split('\n') : []
  const unknown = manifests.filter((file) => !tracked.includes(file))
  return unknown.length ? `git does not track ${unknown.join(', ')}.` : null
}

export function memberProblem(project: ReadProject): string | null {
  // Outside a repository there is no edge to stop at, so nothing above the folder is read.
  const top = gitTop(project.root)
  const above = top && workspaceAbove(project.root, top)
  return above && `This folder is a member of the workspace in ${above}. Its lock file is there: run the command on that folder.`
}

/** Why the package manager may not be started here, or null. */
export function installProblem(project: ReadProject): string | null {
  const { manager, root } = project
  if (manager !== 'npm' && manager !== 'pnpm')
    return `--install runs npm or pnpm. ${manager ? `This project uses ${manager}` : 'The package manager cannot be told from the lock file'}; leave --install out.`
  if (manager !== 'pnpm') return null
  // pnpm runs these files even with --ignore-scripts, and leaving them out would resolve other versions.
  const hooks = ['.pnpmfile.cjs', '.pnpmfile.mjs'].filter((name) => lstatSync(path.join(root, name), { throwIfNoEntry: false }))
  const workspace = project.workspaceFile ? readFileSync(path.join(root, WORKSPACE_FILE), 'utf8') : ''
  if (/^(pnpmfile|configDependencies)\s*:/m.test(workspace)) hooks.push(WORKSPACE_FILE)
  return hooks.length ? `pnpm would run code of the project during the install (${hooks.join(', ')}). Leave --install out and install yourself.` : null
}

/**
 * The options of the install. Without a workspace of its own, the project has to stay on its own: pnpm and npm would otherwise take a
 * workspace of a folder above and write there.
 */
export function installArgs({ manager, workspaceFile, manifests }: ReadProject): string[] {
  if (manager === 'pnpm')
    return ['install', '--ignore-scripts', '--ignore-pnpmfile', '--no-frozen-lockfile', ...(workspaceFile ? [] : ['--ignore-workspace'])]
  const own = manifests.some((m) => m.file === 'package.json' && m.json.workspaces)
  return ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...(own ? [] : ['--no-workspaces'])]
}

const managerEnv = () => ({
  ...process.env,
  npm_config_ignore_scripts: 'true',
  // Do not let pnpm fetch and run another pnpm because package.json names one.
  npm_config_manage_package_manager_versions: 'false',
})

const windows = process.platform === 'win32'

/** Asks the registry, through the package manager and its settings, whether each package has the version. */
export function missingVersions(project: ReadProject, names: string[], version: string): string[] {
  const manager = project.manager === 'pnpm' ? 'pnpm' : 'npm'
  return names.filter((name) => {
    // Only names and versions of a checked form reach the command line.
    if (!isElementName(name)) throw new Refusal(`${name} is not a package name.`)
    try {
      const answer = execFileSync(manager, ['view', `${name}@${version}`, 'version', '--json'], {
        cwd: project.root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 60_000,
        env: managerEnv(),
        shell: windows,
      })
      return !answer.includes(`"${version}"`)
    } catch (error) {
      const { stderr = '', stdout = '', message } = error as Error & { stderr?: string; stdout?: string }
      if (/E404|ERR_PNPM_NO_MATCHING_VERSION|ERR_PNPM_FETCH_404|No match(ing version)? found/i.test(`${stderr}${stdout}`)) return true
      const why = (stderr || stdout || message).trim().split('\n').slice(-3).join(' ')
      throw new Refusal(`The registry could not be asked about ${name}@${version} with ${manager}: ${why} (--offline skips this question).`)
    }
  })
}

// ---- Files and the record

interface Snapshot {
  path: string
  /** base64 of the bytes before the run; null when the file did not exist. */
  before: string | null
  mode: number
  /** For a manifest that the run changes: sha256 of what it says afterwards, however it is laid out. */
  planned?: string
  /** sha256 after a run that finished; null when the run removed the file. */
  after?: string | null
}

interface UpgradeRecord {
  schemaVersion: 1
  state: 'pending' | 'done'
  target: string
  files: Snapshot[]
}

const hash = (bytes: Buffer | string | null) => (bytes === null ? null : createHash('sha256').update(bytes).digest('hex'))

/** The content of a manifest without its layout: npm may write it again with another order while it installs. */
function meaning(bytes: Buffer | string | null): string | null {
  const sorted = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sorted)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, item]) => [key, sorted(item)]))
        : value
  if (bytes === null) return null
  try {
    return hash(JSON.stringify(sorted(JSON.parse(String(bytes).replace(/^\uFEFF/, '')))))
  } catch {
    return hash(bytes)
  }
}

/** A path the tool may write: a file it knows, inside the root, with no link on the way. */
function safePath(root: string, relative: string): string {
  const parts = relative.split('/')
  const name = parts.at(-1)!
  const known = name === 'package.json' || name === WORKSPACE_FILE || name in LOCKFILES || relative === RECORD || relative === `${RECORD_DIR}/.gitignore`
  if (!known || path.isAbsolute(relative) || parts.some((part) => !part || part === '..' || part.includes('\\')))
    throw new Refusal(`${relative} is not a file of an upgrade.`)
  let at = root
  for (const part of parts) {
    at = path.join(at, part)
    if (lstatSync(at, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Refusal(`${relative} goes through a symbolic link.`)
  }
  return at
}

function read(root: string, relative: string): Buffer | null {
  const file = safePath(root, relative)
  return lstatSync(file, { throwIfNoEntry: false }) ? readFileSync(file) : null
}

/** Written beside the file and renamed over it, so that it is never half there. */
function write(root: string, relative: string, bytes: Buffer | string | null, mode = 0o644) {
  const file = safePath(root, relative)
  if (bytes === null) {
    if (lstatSync(file, { throwIfNoEntry: false })) unlinkSync(file)
    return
  }
  const temporary = `${file}.${process.pid}.tmp`
  writeFileSync(temporary, bytes, { flag: 'wx', mode })
  try {
    chmodSync(temporary, mode)
    renameSync(temporary, file)
  } catch (error) {
    unlinkSync(temporary)
    throw error
  }
}

export function readRecord(root: string): UpgradeRecord | null {
  const bytes = read(root, RECORD)
  if (!bytes) return null
  try {
    const record = JSON.parse(bytes.toString('utf8')) as UpgradeRecord
    if (record.schemaVersion === 1 && Array.isArray(record.files)) return record
  } catch {
    // Reported below.
  }
  throw new Refusal(`${RECORD} cannot be read. Look at it, and delete it when nothing has to be put back.`)
}

function writeRecord(root: string, record: UpgradeRecord | Buffer | null) {
  if (record === null) {
    write(root, RECORD, null)
    write(root, `${RECORD_DIR}/.gitignore`, null)
    try {
      rmdirSync(path.join(root, RECORD_DIR))
    } catch {
      // Not there, or something else was put into it.
    }
    return
  }
  mkdirSync(path.join(root, RECORD_DIR), { recursive: true })
  // The folder ignores itself, so that it never shows up in git and is never committed by accident.
  if (!read(root, `${RECORD_DIR}/.gitignore`)) write(root, `${RECORD_DIR}/.gitignore`, '*\n')
  write(root, RECORD, Buffer.isBuffer(record) ? record : `${JSON.stringify(record, null, 2)}\n`, 0o600)
}

function restore(root: string, files: Snapshot[]): string[] {
  return files.flatMap((file) => {
    try {
      const before = file.before === null ? null : Buffer.from(file.before, 'base64')
      if (hash(read(root, file.path)) !== hash(before)) write(root, file.path, before, file.mode)
      return []
    } catch (error) {
      return [`${file.path}: ${(error as Error).message}`]
    }
  })
}

// ---- The run

function runInstall(project: ReadProject, started: (child: ChildProcess) => void) {
  return new Promise<void>((resolve, reject) => {
    // Its output goes to stderr, so that --json stays clean. Its own process group, so that all of it can be stopped.
    const { root, manager } = project
    const child = spawn(manager!, installArgs(project), { cwd: root, stdio: ['ignore', 2, 2], env: managerEnv(), detached: !windows, shell: windows })
    started(child)
    child.on('error', reject)
    child.on('close', (code, signal) =>
      code === 0 ? resolve() : reject(new Error(`${manager} install ended with ${signal ?? `exit code ${code}`}.`)),
    )
  })
}

const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const

/** Writes the changes and, with `install`, lets the package manager write the lock file. All of it or none of it. */
export async function apply(project: ReadProject, changes: Change[], target: string, install: boolean): Promise<string[]> {
  const { root } = project
  const edited = project.manifests.flatMap((manifest) => {
    const own = changes.filter((change) => change.file === manifest.file)
    return own.length ? [{ file: manifest.file, text: editManifest(manifest.text, own) }] : []
  })
  if (!edited.length && !install) return []

  // Every file the run or the package manager can touch, as it is now; a lock file that is not there yet is removed again.
  const folders = project.manifests.map((m) => path.posix.dirname(m.file))
  const created = project.manager === 'pnpm' ? 'pnpm-lock.yaml' : project.manager === 'npm' ? 'package-lock.json' : null
  const paths = [
    ...project.manifests.map((m) => m.file),
    ...(project.workspaceFile ? [WORKSPACE_FILE] : []),
    ...folders.flatMap((folder) =>
      Object.keys(LOCKFILES)
        .map((name) => path.posix.join(folder, name))
        .filter((file) => (install && path.posix.basename(file) === created) || lstatSync(path.join(root, file), { throwIfNoEntry: false })),
    ),
  ]
  const files: Snapshot[] = [...new Set(paths)].map((file) => {
    const bytes = read(root, file)
    const planned = edited.find((e) => e.file === file)
    return {
      path: file,
      before: bytes?.toString('base64') ?? null,
      mode: bytes ? statSync(path.join(root, file)).mode & 0o777 : 0o644,
      ...(path.posix.basename(file) === 'package.json' ? { planned: meaning(planned?.text ?? bytes)! } : {}),
    }
  })

  const previous = read(root, RECORD)
  let interrupted: NodeJS.Signals | null = null
  let child: ChildProcess | undefined
  const kill = (signal: NodeJS.Signals) => {
    if (!child?.pid || child.exitCode !== null) return
    try {
      if (windows) child.kill(signal)
      else process.kill(-child.pid, signal)
    } catch {
      // It has ended already.
    }
  }
  const stop = (signal: NodeJS.Signals) => {
    interrupted = signal
    kill(signal)
    setTimeout(() => kill('SIGKILL'), 5000).unref()
  }
  const check = async () => {
    await tick()
    if (interrupted) throw new Error(`Interrupted by ${interrupted}.`)
  }
  for (const signal of SIGNALS) process.on(signal, stop)
  try {
    // Before the first change: if the process is killed outright, `undo` still finds what was there.
    writeRecord(root, { schemaVersion: 1, state: 'pending', target, files })
    for (const { file, text } of edited) {
      await check()
      write(root, file, text, files.find((f) => f.path === file)!.mode)
    }
    if (install) {
      await check()
      await runInstall(project, (c) => (child = c))
      // The manifests stay as written here, also when the package manager lays them out anew.
      for (const manifest of project.manifests) {
        const text = edited.find((e) => e.file === manifest.file)?.text ?? manifest.text
        if (hash(read(root, manifest.file)) !== hash(text)) write(root, manifest.file, text, files.find((f) => f.path === manifest.file)!.mode)
      }
    }
    await check()
    const touched = files.map((f) => ({ ...f, after: hash(read(root, f.path)) })).filter((f) => f.after !== hash(f.before === null ? null : Buffer.from(f.before, 'base64')))
    if (touched.length) writeRecord(root, { schemaVersion: 1, state: 'done', target, files: touched })
    else writeRecord(root, previous)
    return touched.map((f) => f.path)
  } catch (error) {
    const reason = interrupted ? `Interrupted by ${interrupted}.` : (error as Error).message
    const left = restore(root, files)
    if (left.length) throw new Error(`${reason} Not everything could be put back:\n${left.join('\n')}\n${RECOVER}`)
    writeRecord(root, previous)
    throw new Error(
      `${reason} Every file is as it was before.${install ? ' node_modules may hold other versions: install again.' : ''}`,
    )
  } finally {
    for (const signal of SIGNALS) process.off(signal, stop)
  }
}

/** Puts back what the last run changed. Refuses, and changes nothing, when a file has changed since. */
export function undo(root: string): { restored: string[]; target: string } {
  const record = readRecord(root)
  if (!record) throw new Refusal(`There is nothing to undo: ${RECORD} does not exist.`)
  const changed = record.files.filter((file) => {
    const now = hash(read(root, file.path))
    if (now === hash(file.before === null ? null : Buffer.from(file.before, 'base64'))) return false
    if (record.state === 'done') return now !== file.after
    // An interrupted run: what the package manager was writing is put back, a manifest only when it says what the run wrote.
    if (file.planned === undefined) return false
    const says = meaning(read(root, file.path))
    return says !== file.planned && says !== meaning(file.before === null ? null : Buffer.from(file.before, 'base64'))
  })
  if (changed.length)
    throw new Refusal(`Changed since the upgrade: ${changed.map((f) => f.path).join(', ')}. Nothing was put back; use git, or restore these files first.`)
  const left = restore(root, record.files)
  if (left.length) throw new Error(`Not everything could be put back:\n${left.join('\n')}`)
  writeRecord(root, null)
  return { restored: record.files.map((f) => f.path), target: record.target }
}

export { RECOVER }
