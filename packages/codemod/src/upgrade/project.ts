/*
 * Reads one project: its own folder and the workspaces it declares. Nothing above or beside it is scanned, and no link is followed:
 * a file that is a symbolic link is reported and left unread.
 */
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'

export const SECTIONS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'] as const
export const LOCKFILES = {
  'pnpm-lock.yaml': 'pnpm',
  'package-lock.json': 'npm',
  'npm-shrinkwrap.json': 'npm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
} as const
export const WORKSPACE_FILE = 'pnpm-workspace.yaml'
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

/** A problem that stops a command before it changes anything. */
export class Refusal extends Error {}

export const isElementName = (name: string) => /^@ispa-tech\/element-[a-z0-9-]+$/.test(name)

export interface Manifest {
  /** Relative to the project root, with forward slashes. */
  file: string
  text: string
  json: Record<string, any>
}

export interface Declaration {
  ecosystem: 'npm' | 'composer' | 'pub'
  file: string
  section: string
  name: string
  spec: string
}

export interface Entry {
  file: string
  name: string
  spec: string
}

export interface Lock {
  file: string
  manager: PackageManager
  /** Every version of each Element package that the lock file holds. */
  versions: Record<string, string[]>
  /** What the lock file records for each folder: `importers[folder][name]` is the range it was written for. */
  importers: Record<string, Record<string, string[]>> | null
}

export interface Project {
  root: string
  manifests: Manifest[]
  declarations: Declaration[]
  overrides: Entry[]
  catalogs: (Entry & { catalog: string })[]
  locks: Lock[]
  manager: PackageManager | null
  workspaceFile: boolean
  warnings: string[]
}

// ---- Reading inside the project

/** The text of `relative`, or null when there is no such file. A link is never read. */
export function readInside(root: string, relative: string, warnings?: string[]): string | null {
  const parts = relative.split('/')
  let at = root
  for (const [index, part] of parts.entries()) {
    if (part === '..' || part === '') throw new Refusal(`${relative} is not a path inside the project.`)
    at = path.join(at, part)
    const stat = lstatSync(at, { throwIfNoEntry: false })
    if (!stat) return null
    if (stat.isSymbolicLink()) {
      warnings?.push(`${parts.slice(0, index + 1).join('/')} is a symbolic link: it is not followed.`)
      return null
    }
  }
  return lstatSync(at).isFile() ? readFileSync(at, 'utf8') : null
}

function parseJson(file: string, text: string): Record<string, any> {
  try {
    const json = JSON.parse(text.replace(/^\uFEFF/, ''))
    if (json && typeof json === 'object' && !Array.isArray(json)) return json
  } catch (error) {
    throw new Refusal(`${file} is not valid JSON: ${(error as Error).message}`)
  }
  throw new Refusal(`${file} is not a JSON object.`)
}

// ---- pnpm-workspace.yaml

const unquote = (value: string) => value.replace(/^(['"])(.*)\1$/, '$2')

/** Lines without comments, with their indentation. Enough for the plain block maps and lists of pnpm's files. */
function yamlLines(text: string) {
  return text.split(/\r?\n/).flatMap((raw) => {
    const line = raw.replace(/(^|\s)#.*$/, '').trimEnd()
    return line.trim() ? [{ indent: line.length - line.trimStart().length, text: line.trim() }] : []
  })
}

const pair = (text: string) => {
  const match = /^('[^']*'|"[^"]*"|[^:]+?)\s*:(?:\s+(.*))?$/.exec(text)
  return match ? { key: unquote(match[1]!), value: unquote(match[2] ?? '') } : null
}

function readWorkspaceFile(text: string) {
  const packages: string[] = []
  const catalogs: { catalog: string; name: string; spec: string }[] = []
  const overrides: { name: string; spec: string }[] = []
  let top = ''
  let catalog = ''
  for (const line of yamlLines(text)) {
    const entry = pair(line.text)
    if (line.indent === 0 && !line.text.startsWith('-')) {
      top = entry?.key ?? ''
      const inline = entry?.value
      if (/^(catalogs?|overrides)$/.test(top) && inline && inline !== '{}')
        throw new Refusal(`${WORKSPACE_FILE}: "${top}" is written in a form that is not read. Write it as a block.`)
      if (top === 'packages' && inline) {
        const list = /^\[(.*)\]$/.exec(inline)
        if (!list) throw new Refusal(`${WORKSPACE_FILE}: "packages" is written in a form that is not read. Write it as a list.`)
        packages.push(...list[1]!.split(',').map((item) => unquote(item.trim())).filter(Boolean))
      }
      continue
    }
    if (top === 'packages') {
      if (!line.text.startsWith('- ')) throw new Refusal(`${WORKSPACE_FILE}: "packages" is written in a form that is not read.`)
      packages.push(unquote(line.text.slice(2).trim()))
    } else if (top === 'catalog' && entry) catalogs.push({ catalog: 'default', name: entry.key, spec: entry.value })
    else if (top === 'catalogs' && entry) {
      if (!entry.value) catalog = entry.key
      else catalogs.push({ catalog, name: entry.key, spec: entry.value })
    } else if (top === 'overrides' && entry) overrides.push({ name: entry.key, spec: entry.value })
  }
  return { packages, catalogs, overrides }
}

// ---- Workspaces

/** The folders, relative to the root, that the patterns name and that hold a package.json. */
function members(root: string, patterns: string[], warnings: string[]): string[] {
  const clean = patterns.map((p) => p.replace(/^(!?)\.\//, '$1').replace(/\/+$/, ''))
  const outside = clean.filter((p) => /^!?(\/|[a-zA-Z]:)|(^|\/)\.\.(\/|$)/.test(p))
  for (const pattern of outside) warnings.push(`The workspace pattern "${pattern}" leaves the project: it is not followed.`)
  const include = clean.filter((p) => !p.startsWith('!') && !outside.includes(p))
  const exclude = clean.filter((p) => p.startsWith('!')).map((p) => p.slice(1))
  if (!include.length) return []
  const depth = include.some((p) => p.includes('**')) ? 8 : Math.max(...include.map((p) => p.split('/').length))
  const found: string[] = []
  const walk = (relative: string, level: number) => {
    for (const entry of readdirSync(path.join(root, relative), { withFileTypes: true })) {
      // A link is no directory here, so the walk stays inside the project.
      if (!entry.isDirectory() || entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      const child = relative ? `${relative}/${entry.name}` : entry.name
      if (include.some((p) => path.posix.matchesGlob(child, p)) && !exclude.some((p) => path.posix.matchesGlob(child, p)))
        if (lstatSync(path.join(root, child, 'package.json'), { throwIfNoEntry: false })) found.push(child)
      if (level < depth) walk(child, level + 1)
    }
  }
  walk('', 1)
  return found.sort()
}

const workspacePatterns = (json: Record<string, any>): string[] =>
  (Array.isArray(json.workspaces) ? json.workspaces : (json.workspaces?.packages ?? [])).filter((p: unknown) => typeof p === 'string')

// ---- Lock files

function addVersion(versions: Record<string, string[]>, name: string, version: string) {
  const list = (versions[name] ??= [])
  if (!list.includes(version)) list.push(version)
}

function readNpmLock(file: string, text: string): Lock {
  const json = parseJson(file, text)
  const versions: Record<string, string[]> = {}
  const importers: Record<string, Record<string, string[]>> = {}
  for (const [key, value] of Object.entries<any>(json.packages ?? {})) {
    const name = /(?:^|\/)node_modules\/(@ispa-tech\/element-[a-z0-9-]+)$/.exec(key)?.[1]
    if (name && value.version && !value.link) addVersion(versions, name, value.version)
    if (!key.includes('node_modules')) {
      const own = (importers[key || '.'] = {} as Record<string, string[]>)
      for (const section of SECTIONS)
        for (const [dependency, spec] of Object.entries<string>(value[section] ?? {}))
          if (isElementName(dependency)) (own[dependency] ??= []).push(spec)
    }
  }
  return { file, manager: 'npm', versions, importers: json.packages ? importers : null }
}

function readPnpmLock(file: string, text: string): Lock {
  const versions: Record<string, string[]> = {}
  const importers: Record<string, Record<string, string[]>> = {}
  let top = ''
  let importer = ''
  let name = ''
  for (const line of yamlLines(text)) {
    const entry = pair(line.text)
    if (line.indent === 0) top = entry?.key ?? ''
    else if (top === 'importers') {
      if (line.indent === 2 && entry) importers[(importer = entry.key)] = {}
      else if (line.indent === 6 && entry) name = entry.key
      else if (line.indent === 8 && entry?.key === 'specifier' && isElementName(name) && importer) (importers[importer]![name] ??= []).push(entry.value)
    } else if (top === 'packages' && line.indent === 2) {
      const found = /^['"]?\/?(@ispa-tech\/element-[a-z0-9-]+)[@/](\d[^('":_]*)/.exec(line.text)
      if (found) addVersion(versions, found[1]!, found[2]!)
    }
  }
  return { file, manager: 'pnpm', versions, importers: Object.keys(importers).length ? importers : null }
}

function readYarnLock(file: string, text: string): Lock {
  const versions: Record<string, string[]> = {}
  let name = ''
  for (const line of text.split(/\r?\n/)) {
    if (/^\S/.test(line)) name = /^"?(@ispa-tech\/element-[a-z0-9-]+)@/.exec(line)?.[1] ?? ''
    const version = name && /^\s+version:?\s+"?([^"\s]+)"?/.exec(line)?.[1]
    if (version) addVersion(versions, name, version)
  }
  return { file, manager: 'yarn', versions, importers: null }
}

// ---- Composer and pub

function composer(root: string, folder: string, warnings: string[]) {
  const at = (name: string) => (folder ? `${folder}/${name}` : name)
  const declarations: Declaration[] = []
  const locked: string[] = []
  const manifest = readInside(root, at('composer.json'), warnings)
  if (manifest !== null) {
    const json = parseJson(at('composer.json'), manifest)
    for (const section of ['require', 'require-dev']) {
      const spec = json[section]?.['ispa-tech/element-blade']
      if (typeof spec === 'string')
        declarations.push({ ecosystem: 'composer', file: at('composer.json'), section, name: 'ispa-tech/element-blade', spec })
    }
  }
  const lock = declarations.length ? readInside(root, at('composer.lock'), warnings) : null
  if (lock !== null) {
    const json = parseJson(at('composer.lock'), lock)
    for (const item of [...(json.packages ?? []), ...(json['packages-dev'] ?? [])])
      if (item.name === 'ispa-tech/element-blade') locked.push(String(item.version).replace(/^v/, ''))
  }
  return { declarations, locked }
}

function pub(root: string, folder: string, warnings: string[]) {
  const at = (name: string) => (folder ? `${folder}/${name}` : name)
  const declarations: Declaration[] = []
  const locked: string[] = []
  const manifest = readInside(root, at('pubspec.yaml'), warnings)
  if (manifest !== null) {
    let section = ''
    const lines = yamlLines(manifest)
    for (const [index, line] of lines.entries()) {
      const entry = pair(line.text)
      if (line.indent === 0) section = entry?.key ?? ''
      else if (entry?.key === 'ispa_element' && /^(dev_)?dependencies$|^dependency_overrides$/.test(section)) {
        // A map (path or git) has no number; it is reported with what it says.
        const spec = entry.value || (lines[index + 1]?.text ?? '')
        declarations.push({ ecosystem: 'pub', file: at('pubspec.yaml'), section, name: 'ispa_element', spec })
      }
    }
  }
  const lock = declarations.length ? readInside(root, at('pubspec.lock'), warnings) : null
  const version = lock && /^ {2}ispa_element:\r?\n(?: {4}.*\r?\n| {6}.*\r?\n)*? {4}version: "?([^"\r\n]+)/m.exec(lock)?.[1]
  if (version) locked.push(version)
  return { declarations, locked }
}

// ---- The project

function overrideEntries(file: string, block: unknown, prefix = ''): Entry[] {
  if (!block || typeof block !== 'object') return []
  return Object.entries(block).flatMap(([key, value]) => {
    const name = prefix ? `${prefix} > ${key}` : key
    if (typeof value !== 'string') return overrideEntries(file, value, name)
    return name.includes('@ispa-tech/element-') ? [{ file, name, spec: value }] : []
  })
}

export interface ReadProject extends Project {
  composerLocked: string[]
  pubLocked: string[]
}

export function readProject(dir: string): ReadProject {
  let root: string
  try {
    // native: the case as the disk has it, so that apps/web is found as Apps/Web on macOS.
    root = realpathSync.native(path.resolve(dir))
    if (!lstatSync(root).isDirectory()) throw new Error()
  } catch {
    throw new Refusal(`${dir} is not a folder.`)
  }
  const warnings: string[] = []
  const rootText = readInside(root, 'package.json', warnings)
  if (rootText === null && !['composer.json', 'pubspec.yaml'].some((name) => readInside(root, name, warnings) !== null))
    throw new Refusal(`${root} holds no package.json, composer.json or pubspec.yaml. Name the folder of the project.`)

  const project: ReadProject = {
    root,
    manifests: [],
    declarations: [],
    overrides: [],
    catalogs: [],
    locks: [],
    manager: null,
    workspaceFile: false,
    warnings,
    composerLocked: [],
    pubLocked: [],
  }

  const workspaceText = readInside(root, WORKSPACE_FILE, warnings)
  const workspace = workspaceText === null ? null : readWorkspaceFile(workspaceText)
  project.workspaceFile = workspaceText !== null
  const rootJson = rootText === null ? null : parseJson('package.json', rootText)
  if (rootJson) project.manifests.push({ file: 'package.json', text: rootText!, json: rootJson })

  const patterns = [...(workspace?.packages ?? []), ...(rootJson ? workspacePatterns(rootJson) : [])]
  const folders = members(root, patterns, warnings)
  for (const folder of folders) {
    const file = `${folder}/package.json`
    const text = readInside(root, file, warnings)
    if (text !== null) project.manifests.push({ file, text, json: parseJson(file, text) })
  }

  for (const { file, json } of project.manifests) {
    for (const section of SECTIONS)
      for (const [name, spec] of Object.entries(json[section] ?? {})) {
        if (typeof spec !== 'string') continue
        // An alias installs an Element package under another name, so it counts as well.
        if (isElementName(name) || spec.startsWith('npm:@ispa-tech/element-'))
          project.declarations.push({ ecosystem: 'npm', file, section, name, spec })
      }
    for (const block of [json.overrides, json.resolutions, json.pnpm?.overrides])
      project.overrides.push(...overrideEntries(file, block))
  }
  for (const entry of workspace?.overrides ?? [])
    if (entry.name.includes('@ispa-tech/element-')) project.overrides.push({ file: WORKSPACE_FILE, ...entry })
  for (const entry of workspace?.catalogs ?? [])
    if (isElementName(entry.name)) project.catalogs.push({ file: WORKSPACE_FILE, ...entry })

  for (const folder of ['', ...folders]) {
    const php = composer(root, folder, warnings)
    const dart = pub(root, folder, warnings)
    project.declarations.push(...php.declarations, ...dart.declarations)
    project.composerLocked.push(...php.locked)
    project.pubLocked.push(...dart.locked)
  }

  for (const [file, manager] of Object.entries(LOCKFILES)) {
    // bun.lockb is binary: it is noted, not read.
    const text = readInside(root, file, warnings)
    if (text === null) continue
    if (file === 'pnpm-lock.yaml') project.locks.push(readPnpmLock(file, text))
    else if (manager === 'npm') project.locks.push(readNpmLock(file, text))
    else if (file === 'yarn.lock') project.locks.push(readYarnLock(file, text))
    else project.locks.push({ file, manager, versions: {}, importers: null })
  }

  const declared = /^(npm|pnpm|yarn|bun)@/.exec(String(rootJson?.packageManager ?? ''))?.[1] as PackageManager | undefined
  const fromLocks = [...new Set(project.locks.map((lock) => lock.manager))]
  project.manager = declared ?? (fromLocks.length === 1 ? fromLocks[0]! : project.workspaceFile && !fromLocks.length ? 'pnpm' : null)
  if (fromLocks.length > 1) warnings.push(`There are lock files of ${fromLocks.join(' and ')}. Keep one.`)
  return project
}

/** The folder above `root`, inside the same repository, that declares `root` as a workspace member; null when there is none. */
export function workspaceAbove(root: string, top: string): string | null {
  for (let dir = path.dirname(root); dir === top || dir.startsWith(top + path.sep); dir = path.dirname(dir)) {
    const yaml = readInside(dir, WORKSPACE_FILE)
    const json = readInside(dir, 'package.json')
    const patterns = [
      ...(yaml === null ? [] : readWorkspaceFile(yaml).packages),
      ...(json === null ? [] : workspacePatterns(parseJson('package.json', json))),
    ]
    const relative = path.relative(dir, root).split(path.sep).join('/')
    const named = (p: string) => path.posix.matchesGlob(relative, p.replace(/^!?(\.\/)?/, '').replace(/\/+$/, ''))
    if (patterns.some((p) => !p.startsWith('!') && named(p)) && !patterns.some((p) => p.startsWith('!') && named(p))) return dir
    if (dir === top) break
  }
  return null
}
