/*
 * The only part that writes. It changes the version text in package.json files and keeps what it needs to put them back: after a
 * failure or an interrupt at once, later with `undo`. It starts no install and writes no lock file.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setImmediate as tick } from 'node:timers/promises'
import type { Analysis } from './check.ts'
import { isElementName, LOCKFILES, Refusal, workspaceAbove, WORKSPACE_FILE, type ReadProject } from './project.ts'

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
  // A file that git ignores shows no change, and has no earlier state in git either. -z: names as they are, not quoted.
  const tracked = manifests.length ? git(project.root, 'ls-files', '-z', '--', ...manifests).split('\0') : []
  const unknown = manifests.filter((file) => !tracked.includes(file))
  return unknown.length ? `git does not track ${unknown.join(', ')}.` : null
}

export function memberProblem(project: ReadProject): string | null {
  // Outside a repository there is no edge to stop at, so nothing above the folder is read.
  const top = gitTop(project.root)
  const above = top && workspaceAbove(project.root, top)
  return above && `This folder is a member of the workspace in ${above}. Its lock file is there: run the command on that folder.`
}

/** The install a person or an agent runs afterwards, for the package manager of the project. */
export function installCommand({ manager, workspaceFile, manifests, root }: ReadProject): string {
  const rootJson = manifests.find((m) => m.file === 'package.json')?.json
  // Without a workspace of its own, pnpm and npm would take one of a folder above and write there.
  if (manager === 'pnpm') return `pnpm install --ignore-scripts --no-frozen-lockfile${workspaceFile ? '' : ' --ignore-workspace'}`
  if (manager === 'yarn') {
    const berry = /^yarn@(?!1\.)/.test(String(rootJson?.packageManager ?? '')) || lstatSync(path.join(root, '.yarnrc.yml'), { throwIfNoEntry: false })
    return berry ? 'yarn install --mode=skip-build' : 'yarn install --ignore-scripts'
  }
  if (manager === 'bun') return 'bun install --ignore-scripts'
  return `npm install --ignore-scripts${rootJson?.workspaces ? '' : ' --no-workspaces'}`
}

// ---- The registry

const windows = process.platform === 'win32'

/**
 * Asks the registry whether each package has the version, with npm, from an empty folder: no file of the project is read, so none can
 * say which program runs or where the answer comes from. A registry set in the project's .npmrc is therefore not asked.
 * `unasked` says why there is no answer.
 */
export function askRegistry(root: string, names: string[], version: string): { missing: string[]; unasked?: string } {
  const empty = mkdtempSync(path.join(tmpdir(), 'element-ask-'))
  try {
    // Its own package.json, so that npm looks for no project further up.
    writeFileSync(path.join(empty, 'package.json'), '{}')
    // Not a program that the project has installed under the name of npm.
    const search = (process.env.PATH ?? '').split(path.delimiter).filter((dir) => path.isAbsolute(dir) && !dir.startsWith(root + path.sep))
    const missing: string[] = []
    for (const name of names) {
      // Only names and versions of a checked form reach the command line.
      if (!isElementName(name)) throw new Refusal(`${name} is not a package name.`)
      try {
        const answer = execFileSync('npm', ['view', `${name}@${version}`, 'version', '--json', '--no-workspaces'], {
          cwd: empty,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          timeout: 30_000,
          env: { ...process.env, PATH: search.join(path.delimiter), npm_config_ignore_scripts: 'true' },
          shell: windows,
        })
        if (!answer.includes(`"${version}"`)) missing.push(name)
      } catch (error) {
        const { stderr = '', stdout = '', message } = error as Error & { stderr?: string; stdout?: string }
        if (/E404|No match(ing version)? found/i.test(`${stderr}${stdout}`)) missing.push(name)
        else {
          const lines = (stderr || stdout || message).split('\n').filter((line) => line.trim() && !/^npm warn/i.test(line))
          return { missing, unasked: lines.slice(0, 3).join(' ') }
        }
      }
    }
    return { missing }
  } finally {
    rmSync(empty, { recursive: true, force: true })
  }
}

// ---- Files and the record

interface Snapshot {
  path: string
  /** base64 of the bytes before the run. */
  before: string
  /** sha256 of the bytes the run writes. */
  after: string
  mode: number
}

interface UpgradeRecord {
  schemaVersion: 1
  /** `pending` from before the first write until the last one is done. */
  state: 'pending' | 'done'
  target: string
  files: Snapshot[]
}

const hash = (bytes: Buffer | string | null) => (bytes === null ? null : createHash('sha256').update(bytes).digest('hex'))
const original = (file: Snapshot) => Buffer.from(file.before, 'base64')
const LOCK = `${RECORD_DIR}/lock`

/** A path the tool may write: a file it knows, inside the root, with no link on the way. */
function safePath(root: string, relative: string): string {
  const parts = relative.split('/')
  const name = parts.at(-1)!
  const known = name === 'package.json' || [RECORD, LOCK, `${RECORD_DIR}/.gitignore`].includes(relative)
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
function write(root: string, relative: string, bytes: Buffer | string, mode = 0o644) {
  const file = safePath(root, relative)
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

function remove(root: string, relative: string) {
  const file = safePath(root, relative)
  if (lstatSync(file, { throwIfNoEntry: false })) unlinkSync(file)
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
  if (record === null) remove(root, RECORD)
  else write(root, RECORD, Buffer.isBuffer(record) ? record : `${JSON.stringify(record, null, 2)}\n`, 0o600)
}

// ---- One run at a time

const alive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/** Holds `.element-upgrade/lock`, with the PID in it, while `work` reads the record and writes. */
async function locked<T>(root: string, work: () => T | Promise<T>): Promise<T> {
  const file = safePath(root, LOCK)
  for (let attempt = 0; ; attempt++) {
    mkdirSync(path.join(root, RECORD_DIR), { recursive: true })
    try {
      writeFileSync(file, String(process.pid), { flag: 'wx' })
      break
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      // ENOENT: a run that just ended removed the folder.
      if ((code !== 'EEXIST' && code !== 'ENOENT') || attempt > 2) throw error
      if (code === 'ENOENT') continue
      const holder = Number(read(root, LOCK)?.toString())
      if (!holder || alive(holder))
        throw new Refusal(`Another run works on this project (process ${holder || 'unknown'}). If there is none, delete ${LOCK}.`)
      // Its process is gone. Renaming first lets only one of two runs take it over.
      renameSync(file, `${file}.${process.pid}.tmp`)
      unlinkSync(`${file}.${process.pid}.tmp`)
    }
  }
  try {
    // The folder ignores itself, so that it never shows up in git and is never committed by accident.
    if (!read(root, `${RECORD_DIR}/.gitignore`)) write(root, `${RECORD_DIR}/.gitignore`, '*\n')
    return await work()
  } finally {
    remove(root, LOCK)
    if (!read(root, RECORD)) {
      remove(root, `${RECORD_DIR}/.gitignore`)
      try {
        rmdirSync(path.join(root, RECORD_DIR))
      } catch {
        // Something else was put into it, or another run is there.
      }
    }
  }
}

/** Puts back the files that hold what the run wrote. A file that someone else has changed since is left and named. */
function restore(root: string, files: Snapshot[]): string[] {
  return files.flatMap((file) => {
    try {
      const now = hash(read(root, file.path))
      if (now === hash(original(file))) return []
      if (now !== file.after) return [`${file.path}: changed by someone else, left as it is.`]
      write(root, file.path, original(file), file.mode)
      return []
    } catch (error) {
      return [`${file.path}: ${(error as Error).message}`]
    }
  })
}

// ---- The run

const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const
const CHANGED = 'has changed since it was read. Run the command again.'

/** The bytes of a manifest, when they are still what was read at the start. */
function unchanged(root: string, file: string, text: string): Buffer {
  const bytes = read(root, file)
  if (!bytes?.equals(Buffer.from(text))) {
    // Writing the text back would replace every byte that is not UTF-8.
    if (bytes && bytes.toString() === text) throw new Refusal(`${file} is not valid UTF-8: it is not rewritten.`)
    throw new Refusal(`${file} ${CHANGED}`)
  }
  return bytes
}

/** Writes the changes. All of them or none. */
export async function apply(project: ReadProject, changes: Change[], target: string): Promise<string[]> {
  const { root } = project
  const edited = project.manifests.flatMap((manifest) => {
    const own = changes.filter((change) => change.file === manifest.file)
    return own.length ? [{ ...manifest, next: editManifest(manifest.text, own) }] : []
  })
  if (!edited.length) return []

  return locked(root, async () => {
    if (readRecord(root)?.state === 'pending') throw new Refusal(`An earlier upgrade did not finish. ${RECOVER}`)
    const files: Snapshot[] = edited.map(({ file, text, next }) => ({
      path: file,
      before: unchanged(root, file, text).toString('base64'),
      after: hash(next)!,
      mode: statSync(path.join(root, file)).mode & 0o777,
    }))
    const previous = read(root, RECORD)
    let interrupted: NodeJS.Signals | null = null
    const stop = (signal: NodeJS.Signals) => (interrupted = signal)
    const check = async () => {
      await tick()
      if (interrupted) throw new Error(`Interrupted by ${interrupted}.`)
    }
    for (const signal of SIGNALS) process.on(signal, stop)
    try {
      // Before the first change: if the process is killed outright, `undo` still finds what was there.
      writeRecord(root, { schemaVersion: 1, state: 'pending', target, files })
      for (const [index, { file, text, next }] of edited.entries()) {
        await check()
        unchanged(root, file, text)
        write(root, file, next, files[index]!.mode)
      }
      await check()
      writeRecord(root, { schemaVersion: 1, state: 'done', target, files })
      return files.map((f) => f.path)
    } catch (error) {
      const reason = (error as Error).message
      // A file that was refused was not written; restore() leaves it, and it needs no message of its own.
      const left = restore(root, files).filter((line) => !reason.startsWith(line.split(':')[0]!))
      if (left.length) throw new Error(`${reason} Not everything could be put back:\n${left.join('\n')}\n${RECOVER}`)
      writeRecord(root, previous)
      throw new Error(`${reason} Nothing of this run is left in the files.`)
    } finally {
      for (const signal of SIGNALS) process.off(signal, stop)
    }
  })
}

/** Puts back what the last run changed. Refuses, and changes nothing, when a file has changed since. */
export async function undo(root: string): Promise<{ restored: string[]; target: string }> {
  if (!read(root, RECORD) && !read(root, LOCK)) throw new Refusal(`There is nothing to undo: ${RECORD} does not exist.`)
  return locked(root, () => {
    const record = readRecord(root)
    if (!record) throw new Refusal(`There is nothing to undo: ${RECORD} does not exist.`)
    const changed = record.files.filter((file) => {
      const now = hash(read(root, file.path))
      return now !== file.after && now !== hash(original(file))
    })
    if (changed.length)
      throw new Refusal(`Changed since the upgrade: ${changed.map((f) => f.path).join(', ')}. Nothing was put back; use git, or restore these files first.`)
    const left = restore(root, record.files)
    if (left.length) throw new Error(`Not everything could be put back:\n${left.join('\n')}`)
    // What a kill between writing and renaming leaves behind.
    for (const { path: file } of record.files) {
      const dir = path.dirname(path.join(root, file))
      for (const name of readdirSync(dir)) if (/^package\.json\.\d+\.tmp$/.test(name)) unlinkSync(path.join(dir, name))
    }
    writeRecord(root, null)
    return { restored: record.files.map((f) => f.path), target: record.target }
  })
}

export { RECOVER }
