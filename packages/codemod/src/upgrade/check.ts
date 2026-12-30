/* What is used, at which versions, and what does not fit together. Reads only. */
import { realpathSync } from 'node:fs'
import path from 'node:path'
import { NOTES, type Note } from './notes.ts'
import { readInside, type Declaration, type ReadProject } from './project.ts'
import { compareVersions, isElementVersion, parseRange, satisfies } from './versions.ts'

export const SCHEMA_VERSION = 1

export interface Problem {
  code: 'version-mismatch' | 'peer-unsatisfied' | 'lock-stale' | 'installed-mismatch' | 'not-pinned' | 'leading-zeros' | 'lock-missing'
  message: string
  file?: string
  name?: string
}

export type Kind = 'exact' | 'range' | 'protocol' | 'other'

/** One full number of any kind, such as 1.4.2 or 2.0.0-next.4. */
const FULL = /^v?\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
/** The range of an `npm:` alias, or the text itself. */
/** `v2027.01.01` and `2027.1.1` are one number. */
const plain = (version: string) => version.replace(/^v/, '').replace(/(^|\.)0+(?=\d)/g, '$1')
const aliased = (spec: string) => /^npm:@[^@]+@(.+)$/.exec(spec)?.[1] ?? spec

export function kindOf(spec: string): Kind {
  if (FULL.test(spec)) return 'exact'
  if (/^(latest|next)$/.test(spec)) return 'range'
  if (/[:/]/.test(spec)) return 'protocol'
  return parseRange(spec) ? 'range' : 'other'
}

/** `vue` for `@ispa-tech/element-vue`, `blade` and `flutter` for the others. */
export const shortName = (name: string) =>
  name === 'ispa-tech/element-blade' ? 'blade' : name === 'ispa_element' ? 'flutter' : name.replace('@ispa-tech/element-', '')

export interface Analysis {
  dependencies: (Declaration & { kind: Kind })[]
  locked: Record<string, string[]>
  problems: Problem[]
}

const LEADING_ZERO = /(^|[\s^~<>=|v])\d{4}\.(0\d|\d+\.0\d)/

interface Options {
  /** Also demand exact pins, a lock file and installed packages that fit it. */
  strict?: boolean
  /** The version the project is to move to: everything has to allow it, and the old lock file is not looked at. */
  target?: string
}

export function analyse(project: ReadProject, { strict = false, target }: Options = {}): Analysis {
  const dependencies = project.declarations.map((d) => ({ ...d, kind: kindOf(d.spec) }))
  const problems: Problem[] = []
  const locked: Record<string, string[]> = {}
  // With a target, the npm lock file is the one that is about to be written again; Composer and pub are not touched.
  if (!target)
    for (const lock of project.locks)
      for (const [name, versions] of Object.entries(lock.versions)) locked[name] = [...new Set([...(locked[name] ?? []), ...versions])]
  if (project.composerLocked.length) locked['ispa-tech/element-blade'] = [...new Set(project.composerLocked)]
  if (project.pubLocked.length) locked['ispa_element'] = [...new Set(project.pubLocked)]

  // ---- One number for everything. Every number in use, with where it stands.
  const seen = new Map<string, string[]>()
  const use = (version: string, where: string) => seen.set(version, [...(seen.get(version) ?? []), where])
  const catalogOf = (d: Declaration) =>
    project.catalogs.find((c) => c.name === d.name && c.catalog === (d.spec.slice('catalog:'.length) || 'default'))?.spec
  for (const d of dependencies) {
    if (d.section === 'peerDependencies') continue
    const version = d.spec.startsWith('catalog:') ? catalogOf(d) : aliased(d.spec)
    if (version && FULL.test(version)) use(plain(version), `${d.file} ${d.section} ${d.name}`)
  }
  for (const entry of project.overrides) if (FULL.test(entry.spec)) use(entry.spec, `${entry.file} override ${entry.name}`)
  for (const [name, versions] of Object.entries(locked)) for (const version of versions) use(version, `lock file ${name}`)
  if (target) {
    const other = [...seen.keys()].filter((version) => version !== target)
    for (const version of other)
      problems.push({ code: 'version-mismatch', message: `${version} would stay beside ${target}: ${[...new Set(seen.get(version))].join(', ')}.` })
    // Ranges and entries without a number: `seen` does not name them, and they stay as they are.
    const stays = (spec: string) => !FULL.test(spec) && !spec.startsWith('$') && satisfies(target, spec) !== true
    const behind = (file: string, name: string, spec: string) =>
      problems.push({ code: 'version-mismatch', file, name, message: `${file}: ${name} "${spec}" stays as it is and is not ${target}.` })
    for (const d of dependencies) {
      if (d.section === 'peerDependencies') continue
      const value = d.spec.startsWith('catalog:') ? catalogOf(d) : aliased(d.spec)
      if (value === undefined || stays(value)) behind(d.file, d.name, value === undefined || d.spec.startsWith('catalog:') ? `${d.spec} ${value ?? ''}`.trim() : d.spec)
    }
    for (const o of project.overrides) if (stays(o.spec)) behind(o.file, `override ${o.name}`, o.spec)
  } else if (seen.size > 1) {
    const list = [...seen].sort(([a], [b]) => compareVersions(a, b)).map(([v, where]) => `${v} (${[...new Set(where)].join(', ')})`)
    problems.push({ code: 'version-mismatch', message: `The Element packages are on ${seen.size} versions: ${list.join('; ')}.` })
  }

  // ---- Each declaration
  const present = [...(target ? [target] : seen.keys())]
  for (const d of dependencies) {
    const at = { file: d.file, name: d.name }
    if (LEADING_ZERO.test(d.spec))
      problems.push({ code: 'leading-zeros', ...at, message: `${d.file}: ${d.name} "${d.spec}" has leading zeros. Element numbers have none (2027.1.1).` })
    if (d.section === 'peerDependencies') {
      const refused = present.filter((version) => satisfies(version, d.spec) === false)
      if (refused.length)
        problems.push({ code: 'peer-unsatisfied', ...at, message: `${d.file}: the peer range "${d.spec}" of ${d.name} does not allow ${refused.join(' or ')}.` })
    } else if (strict && d.spec.startsWith('catalog:') && !FULL.test(catalogOf(d) ?? ''))
      problems.push({ code: 'not-pinned', ...at, message: `${d.file}: ${d.name} is "${d.spec}", and the catalog does not give one exact version.` })
    else if (strict && d.ecosystem === 'npm' && (d.kind === 'range' || d.kind === 'other'))
      problems.push({ code: 'not-pinned', ...at, message: `${d.file}: ${d.name} is "${d.spec}", not one exact version.` })
  }

  // ---- The lock file against the manifests
  if (!target) {
    const npm = dependencies.filter((d) => d.ecosystem === 'npm' && d.section !== 'peerDependencies')
    for (const lock of project.locks) {
      if (!lock.importers) continue
      for (const d of npm) {
        const folder = path.posix.dirname(d.file)
        const recorded = lock.importers[folder]?.[d.name]
        // pnpm records the number of a catalog entry or of an override, not the words of the manifest.
        if (d.kind === 'protocol' || project.overrides.some((o) => o.name.includes(d.name))) continue
        if (!recorded?.includes(d.spec))
          problems.push({
            code: 'lock-stale',
            file: lock.file,
            name: d.name,
            message: `${lock.file} has ${recorded === undefined ? 'nothing' : `"${recorded.join('", "')}"`} for ${d.name} of ${d.file}, which says "${d.spec}". Install again.`,
          })
      }
    }
    if (strict && npm.some((d) => d.kind !== 'protocol')) {
      if (!project.locks.length) problems.push({ code: 'lock-missing', message: 'There is no lock file. Install, and commit it.' })
      else installed(project, npm, locked, problems)
    }
  }
  return { dependencies, locked, problems }
}

/** What stands in node_modules, where it can be read without leaving the project. Nothing installed is no problem. */
function installed(project: ReadProject, npm: Declaration[], locked: Record<string, string[]>, problems: Problem[]) {
  for (const d of npm) {
    if (!locked[d.name]) continue
    const folder = path.posix.dirname(d.file)
    const bases = folder === '.' ? ['.'] : [folder, '.']
    for (const base of bases) {
      const file = path.posix.join(base, 'node_modules', d.name, 'package.json')
      // pnpm links the package into node_modules/.pnpm, which is inside the project: resolve, then ask again where it is.
      const text = readInstalled(project.root, file)
      if (text === null) continue
      const version = JSON.parse(text).version
      if (!locked[d.name]!.includes(version) && !problems.some((p) => p.code === 'installed-mismatch' && p.name === d.name))
        problems.push({
          code: 'installed-mismatch',
          file,
          name: d.name,
          message: `${file} is ${version}; the lock file has ${locked[d.name]!.join(', ')}. Install again.`,
        })
      break
    }
  }
}

function readInstalled(root: string, file: string): string | null {
  try {
    const real = realpathSync(path.join(root, file))
    if (!real.startsWith(root + path.sep)) return null
    return readInside(root, path.relative(root, real).split(path.sep).join('/'))
  } catch {
    return null
  }
}

/** The notes of the versions after `from` and up to `to`, for the packages in use. */
export function notesBetween(dependencies: Declaration[], from: string | undefined, to: string): Note[] {
  const used = new Set(dependencies.map((d) => shortName(d.name)))
  return NOTES.filter(
    (note) =>
      (!from || compareVersions(note.version, from) > 0) && compareVersions(note.version, to) <= 0 && note.packages.some((p) => used.has(p)),
  )
}

/** The lowest number the project uses now: the pins, else the lock files, else nothing. */
export function currentVersion({ dependencies, locked }: Analysis): string | undefined {
  const versions = [
    ...Object.values(locked).flat(),
    ...dependencies.filter((d) => d.section !== 'peerDependencies').map((d) => d.spec.replace(/^(\^|~|>=|=)/, '')),
  ].filter(isElementVersion)
  return versions.sort(compareVersions)[0]
}
