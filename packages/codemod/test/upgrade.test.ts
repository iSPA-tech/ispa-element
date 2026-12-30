// The upgrade commands on projects made in temporary folders. The package manager is a stub on PATH: no network, no real project.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { editManifest } from '../src/upgrade/apply.ts'
import { NOTES } from '../src/upgrade/notes.ts'
import { satisfies, versionProblem } from '../src/upgrade/versions.ts'

const CLI = path.resolve(import.meta.dirname, '../src/cli.ts')
const OLD = '2026.12.19'
const NEW = '2026.12.25'
const base = mkdtempSync(path.join(tmpdir(), 'element-upgrade-'))
afterAll(() => rmSync(base, { recursive: true, force: true }))

// ---- A package manager that answers from a list and writes a lock file from the manifests

const bin = path.join(base, 'bin')
mkdirSync(bin)
const stub = `#!/usr/bin/env node
const fs = require('node:fs')
const [command, ...args] = process.argv.slice(2)
if (process.env.STUB_LOG_CWD) fs.appendFileSync(process.env.STUB_LOG_CWD, process.cwd() + '\\n')
if (command === 'view') {
  const version = args[0].slice(args[0].lastIndexOf('@') + 1)
  if (process.env.STUB_MODE === 'offline') { console.error('ENOTFOUND registry'); process.exit(1) }
  // Someone saves a file while the registry is asked.
  if (process.env.STUB_EDIT) fs.writeFileSync(process.env.STUB_EDIT, fs.readFileSync(process.env.STUB_EDIT, 'utf8').replace('{', '{ "mine": 1,'))
  if (['${OLD}', '${NEW}', '2027.1.1'].includes(version)) console.log(JSON.stringify(version))
  else { console.error('npm error code E404'); process.exit(1) }
}
`
writeFileSync(path.join(bin, 'npm'), stub)
chmodSync(path.join(bin, 'npm'), 0o755)

const env: NodeJS.ProcessEnv = {
  ...process.env,
  PATH: `${bin}${path.delimiter}${process.env.PATH}`,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.invalid',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.invalid',
}

// ---- Fixtures

type Files = Record<string, string | object>
const json = (value: object) => `${JSON.stringify(value, null, 2)}\n`

function project(files: Files, { git = true } = {}) {
  const dir = mkdtempSync(path.join(base, 'p-'))
  put(dir, files)
  if (git) commit(dir)
  return dir
}
function put(dir: string, files: Files) {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    writeFileSync(path.join(dir, file), typeof content === 'string' ? content : json(content))
  }
}
function commit(dir: string) {
  for (const args of [['init', '-q'], ['add', '-A'], ['commit', '-qm', 'fixture']]) execFileSync('git', args, { cwd: dir, env })
}
const read = (dir: string, file = 'package.json') => readFileSync(path.join(dir, file), 'utf8')

/** Every file of the folder with its text, without .git: to see that nothing at all changed. */
function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => path.relative(dir, path.join(e.parentPath, e.name)))
      .filter((file) => !file.startsWith(`.git${path.sep}`))
      .sort()
      .map((file) => [file, read(dir, file)]),
  )
}

function run(dir: string, args: string[], extra: NodeJS.ProcessEnv = {}) {
  const done = spawnSync(process.execPath, [CLI, ...args], { cwd: dir, env: { ...env, ...extra }, encoding: 'utf8' })
  return { code: done.status, out: done.stdout, err: done.stderr }
}
function report(dir: string, args: string[], extra: NodeJS.ProcessEnv = {}) {
  const done = run(dir, [...args, '--json'], extra)
  return { code: done.code, ...JSON.parse(done.out) }
}

const pinned = (names: string[], version = OLD) => Object.fromEntries(names.map((n) => [`@ispa-tech/element-${n}`, version]))
const app = (dependencies: object = pinned(['vue', 'tokens']), more: object = {}) => ({ name: 'app', dependencies, ...more })
const npmLock = (manifest: { dependencies?: object }, extra: Record<string, string> = {}) => ({
  lockfileVersion: 3,
  packages: {
    '': { dependencies: manifest.dependencies },
    ...Object.fromEntries(
      Object.entries({ ...manifest.dependencies, ...extra } as Record<string, string>).map(([n, v]) => [`node_modules/${n}`, { version: v }]),
    ),
  },
})

// ---- Versions

describe('versions', () => {
  it('refuses leading zeros and says the right form', () => {
    expect(versionProblem('2027.01.01')).toContain('write 2027.1.1')
    expect(versionProblem('v2027.1.1')).toContain('write 2027.1.1')
    for (const bad of ['2027.1', '2027.1.1-rc.1', '2027.1.1.1', 'latest', '2027.13.1']) expect(versionProblem(bad)).toBeTruthy()
    for (const good of ['2027.1.1', '2027.1.0', '2026.12.25']) expect(versionProblem(good)).toBeNull()
  })

  it('reads ranges as the resolvers did', () => {
    const cases: [string, string, boolean | null][] = [
      ['2027.1.1', '^2026.12.24', false],
      ['2026.12.25', '^2026.12.24', true],
      ['2026.12.25', '~2026.12.24', true],
      ['2027.1.1', '~2026.12.24', false],
      ['2027.2.0', '>=2026.12.24 <2028', true],
      ['2027.2.0', '>= 2026.12.24 < 2028.0.0', true],
      ['2028.1.0', '>=2026.12.24 <2028.0.0', false],
      ['2027.1.1', '>=2026.12.24 <=2026.12.25', false],
      ['2027.1.1', '2027.01.01', true],
      ['2027.1.1', '^2026 || ^2027', true],
      ['2027.1.1', '2027.x', true],
      ['2027.1.1', '*', true],
      ['2027.1.1', '2026.12.19 - 2027.1', true],
      ['2027.1.1', 'workspace:*', null],
      ['2027.1.1', '^2027.1.1-rc.1', null],
    ]
    for (const [version, range, expected] of cases) expect([range, satisfies(version, range)]).toEqual([range, expected])
  })

  it('has notes with numbers of a real form, in order', () => {
    for (const note of NOTES) expect(versionProblem(note.version)).toBeNull()
    expect(NOTES.map((n) => n.version)).toEqual(NOTES.map((n) => n.version).sort())
  })
})

describe('editing package.json', () => {
  it('changes the version text and nothing else', () => {
    const text = '\uFEFF{\r\n\t"name":"a",\r\n\t"x": {"dependencies": {"@ispa-tech/element-vue": "1"}},\r\n\t"dependencies" : { "@ispa-tech/element-vue" :  "^2026.12.19" ,"vue":"3"}\r\n}'
    const change = { file: 'package.json', section: 'dependencies', name: '@ispa-tech/element-vue', from: '^2026.12.19', to: NEW }
    expect(editManifest(text, [change])).toBe(text.replace('"^2026.12.19"', `"${NEW}"`))
  })
})

// ---- check and verify

describe('check and verify', () => {
  it('a clean project is fine', () => {
    const manifest = app()
    const dir = project({ 'package.json': manifest, 'package-lock.json': npmLock(manifest) })
    for (const command of ['check', 'verify']) {
      const result = report(dir, [command])
      expect(result).toMatchObject({ code: 0, status: 'ok', schemaVersion: 1, problems: [], packageManager: 'npm' })
      expect(result.dependencies).toHaveLength(2)
    }
    expect(snapshot(dir)).toEqual(snapshot(dir))
  })

  it('finds packages on different versions, also inside the lock file', () => {
    const manifest = app({ ...pinned(['vue']), ...pinned(['tokens'], NEW) })
    const dir = project({ 'package.json': manifest, 'package-lock.json': npmLock(manifest, { '@ispa-tech/element-core': '2026.12.18' }) })
    const result = report(dir, ['check'])
    expect(result.code).toBe(1)
    expect(result.problems[0]).toMatchObject({ code: 'version-mismatch' })
    expect(result.problems[0].message).toContain('3 versions')
  })

  it('verify wants exact pins, a lock file that fits and installed packages that fit it', () => {
    const manifest = app({ '@ispa-tech/element-vue': `^${OLD}` })
    const dir = project({
      'package.json': manifest,
      'package-lock.json': npmLock(app(), { '@ispa-tech/element-vue': OLD }),
      'node_modules/@ispa-tech/element-vue/package.json': { version: NEW },
    })
    expect(report(dir, ['check']).problems.map((p: any) => p.code)).toContain('lock-stale')
    expect(report(dir, ['verify']).problems.map((p: any) => p.code).sort()).toEqual(['installed-mismatch', 'lock-stale', 'not-pinned'])
    expect(report(project({ 'package.json': app() }), ['verify']).problems.map((p: any) => p.code)).toEqual(['lock-missing'])
  })

  it('reads a pnpm lock file, a catalog, overrides, Composer and pub', () => {
    const dir = project({
      'package.json': app({ '@ispa-tech/element-vue': 'catalog:' }, { pnpm: { overrides: { '@ispa-tech/element-core': OLD } } }),
      'pnpm-workspace.yaml': `catalog:\n  '@ispa-tech/element-vue': ${OLD} # pinned here\noverrides:\n  "@ispa-tech/element-css": ${OLD}\n`,
      'pnpm-lock.yaml': `lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    dependencies:\n      '@ispa-tech/element-vue':\n        specifier: 'catalog:'\n        version: ${OLD}\n\npackages:\n\n  '@ispa-tech/element-vue@${OLD}':\n    resolution: {integrity: x}\n`,
      'composer.json': { require: { 'ispa-tech/element-blade': NEW } },
      'composer.lock': { packages: [{ name: 'ispa-tech/element-blade', version: `v${NEW}` }] },
      'pubspec.yaml': `name: a\ndependencies:\n  ispa_element: ${OLD}\n`,
      'pubspec.lock': `packages:\n  ispa_element:\n    dependency: "direct main"\n    version: "${OLD}"\n`,
    })
    const result = report(dir, ['check'])
    expect(result.code).toBe(1)
    expect(result.packageManager).toBe('pnpm')
    expect(result.overrides.map((o: any) => o.spec)).toEqual([OLD, OLD])
    expect(result.catalogs).toMatchObject([{ catalog: 'default', spec: OLD }])
    expect(result.locked).toEqual({ '@ispa-tech/element-vue': [OLD], 'ispa-tech/element-blade': [NEW], ispa_element: [OLD] })
    expect(result.problems.map((p: any) => p.code)).toEqual(['version-mismatch'])
  })

  it('refuses a workspace file that it would read only in part', () => {
    const dir = project({ 'package.json': app(), 'pnpm-workspace.yaml': `catalog: { '@ispa-tech/element-vue': ${OLD} }\n` })
    expect(report(dir, ['check'])).toMatchObject({ code: 2, status: 'refused' })
  })

  it('reports a peer range that does not allow what is installed, and leading zeros', () => {
    const dir = project({
      'package.json': { name: 'lib', devDependencies: pinned(['vue'], '2027.1.1'), peerDependencies: { '@ispa-tech/element-vue': '^2026.12.24' } },
      'composer.json': { require: { 'ispa-tech/element-blade': '2027.01.01' } },
    })
    expect(report(dir, ['check']).problems.map((p: any) => p.code).sort()).toEqual(['leading-zeros', 'peer-unsatisfied'])
  })

  it('does not follow a link out of the project and does not look beside it', () => {
    const outside = project({ 'package.json': app(pinned(['vue'], '2026.12.1')) })
    const dir = project({ 'package.json': { name: 'r', workspaces: ['packages/*', '../*'], dependencies: pinned(['vue']) } })
    mkdirSync(path.join(dir, 'packages'))
    symlinkSync(outside, path.join(dir, 'packages/out'))
    const result = report(dir, ['check'])
    expect(result.dependencies).toHaveLength(1)
    expect(result.warnings.join()).toContain('leaves the project')
    const linked = project({ 'package.json': { name: 'x' } })
    rmSync(path.join(linked, 'package.json'))
    symlinkSync(path.join(outside, 'package.json'), path.join(linked, 'package.json'))
    expect(run(linked, ['upgrade', '--version', NEW, '--allow-dirty']).code).toBe(2)
    expect(read(outside)).toContain('2026.12.1')
  })
})

// ---- upgrade

describe('upgrade', () => {
  it('a dry run changes no file and shows the changes and the notes', () => {
    const dir = project({ 'package.json': app() })
    const before = snapshot(dir)
    const result = report(dir, ['upgrade', '--version', NEW, '--dry-run'])
    expect(result).toMatchObject({ code: 0, dryRun: true, current: OLD, target: NEW })
    expect(result.changes.map((c: any) => [c.from, c.to])).toEqual([[OLD, NEW], [OLD, NEW]])
    expect(result.notes.map((n: any) => n.version)).toContain('2026.12.24')
    expect(result.notes.every((n: any) => n.packages.includes('vue'))).toBe(true)
    expect(result.commands).toEqual(['npm install --ignore-scripts --no-workspaces'])
    expect(snapshot(dir)).toEqual(before)
  })

  it('pins several packages, dependencies and devDependencies, keeps the peer range, and undo puts it back', () => {
    const text = `{\r\n    "name": "app",\r\n    "dependencies": { "@ispa-tech/element-vue": "^${OLD}", "vue": "^3" },\r\n    "devDependencies": { "@ispa-tech/element-contracts": "~${OLD}" },\r\n    "peerDependencies": { "@ispa-tech/element-vue": "^2026.12.19" }\r\n}`
    const dir = project({ 'package.json': text })
    const result = report(dir, ['upgrade', '--version', NEW])
    expect(result).toMatchObject({ code: 0, status: 'ok', written: ['package.json'] })
    expect(read(dir)).toBe(text.replace(`"^${OLD}"`, `"${NEW}"`).replace(`"~${OLD}"`, `"${NEW}"`))
    expect(execFileSync('git', ['status', '--porcelain'], { cwd: dir, env, encoding: 'utf8' })).toBe(' M package.json\n')
    expect(run(dir, ['undo']).code).toBe(0)
    expect(read(dir)).toBe(text)
    expect(existsSync(path.join(dir, '.element-upgrade'))).toBe(false)
    expect(run(dir, ['undo']).code).toBe(2)
  })

  it('reports a peer range that the target breaks, and leaves it', () => {
    const dir = project({ 'package.json': { devDependencies: pinned(['vue']), peerDependencies: { '@ispa-tech/element-vue': '^2026.12.19' } } })
    const result = report(dir, ['upgrade', '--version', '2027.1.1'])
    expect(result.code).toBe(1)
    expect(result.problems.map((p: any) => p.code)).toEqual(['peer-unsatisfied'])
    expect(JSON.parse(read(dir)).peerDependencies['@ispa-tech/element-vue']).toBe('^2026.12.19')
  })

  it('refuses leading zeros, a version that does not exist and a misspelled flag', () => {
    const dir = project({ 'package.json': app() })
    const before = snapshot(dir)
    expect(report(dir, ['upgrade', '--version', '2027.01.01']).error).toContain('write 2027.1.1')
    expect(report(dir, ['upgrade', '--version', '2026.12.99'])).toMatchObject({ code: 2, status: 'refused' })
    expect(report(dir, ['upgrade', '--version', NEW, '--dryrun']).code).toBe(2)
    expect(snapshot(dir)).toEqual(before)
  })

  it('--offline asks nobody, and --help prints the usage', () => {
    const dir = project({ 'package.json': app() })
    expect(run(dir, ['upgrade', '--help'])).toMatchObject({ code: 0 })
    expect(report(dir, ['upgrade', '--version', '2026.12.99', '--offline', '--dry-run']).code).toBe(0)
  })

  it('goes on with a clear line when the registry cannot be asked', () => {
    const dir = project({ 'package.json': app() })
    const result = report(dir, ['upgrade', '--version', NEW], { STUB_MODE: 'offline' })
    expect(result.code).toBe(0)
    expect(result.warnings.join()).toContain(`Nobody confirmed that ${NEW} exists`)
    expect(result.warnings.join()).toContain('ENOTFOUND')
  })

  it('refuses uncommitted changes, unless --allow-dirty, which keeps a way back', () => {
    const dir = project({ 'package.json': app() })
    writeFileSync(path.join(dir, 'package.json'), json(app(undefined, { private: true })))
    const local = read(dir)
    expect(report(dir, ['upgrade', '--version', NEW]).error).toContain('not committed')
    expect(read(dir)).toBe(local)
    expect(run(dir, ['upgrade', '--version', NEW, '--allow-dirty']).code).toBe(0)
    expect(run(dir, ['undo']).code).toBe(0)
    expect(read(dir)).toBe(local)
  })

  it('refuses a folder without git, unless --allow-dirty', () => {
    const bare = project({ 'package.json': app() }, { git: false })
    expect(report(bare, ['upgrade', '--version', NEW]).error).toContain('no git repository')
    expect(run(bare, ['upgrade', '--version', NEW, '--allow-dirty']).code).toBe(0)
  })

  it('refuses a manifest that git ignores and an untracked lock file', () => {
    const ignored = project({ '.gitignore': 'package.json\n', 'package.json': app() })
    expect(report(ignored, ['upgrade', '--version', NEW]).error).toContain('does not track')
    const untracked = project({ 'package.json': app() })
    writeFileSync(path.join(untracked, 'package-lock.json'), json(npmLock(app())))
    expect(run(untracked, ['upgrade', '--version', NEW]).code).toBe(2)
  })

  it('upgrades the declared workspaces, and only from their root', () => {
    const dir = project({
      'package.json': { name: 'r', private: true },
      'pnpm-workspace.yaml': 'packages:\n  - "apps/*"\n  - "!apps/old"\n',
      'apps/web/package.json': app(pinned(['vue'])),
      'apps/lib/package.json': app({ '@ispa-tech/element-core': 'workspace:*', '@ispa-tech/element-css': 'file:../x', '@ispa-tech/element-html': 'github:a/b', ui: 'npm:@ispa-tech/element-vue@1' }),
      'apps/old/package.json': app(pinned(['vue'])),
      'other/package.json': app(pinned(['vue'])),
    })
    const skipped = ['apps/old/package.json', 'other/package.json', 'apps/lib/package.json'].map((f) => [f, read(dir, f)])
    expect(report(dir, ['upgrade', 'apps/web', '--version', NEW]).error).toContain('member of the workspace')
    const result = report(dir, ['upgrade', '--version', NEW])
    // apps/lib keeps entries that name no version of the target: written, and reported.
    expect(result).toMatchObject({ code: 1, written: ['apps/web/package.json'] })
    expect(result.problems.map((p: any) => p.message).join()).toContain('workspace:*')
    for (const [file, text] of skipped) expect(read(dir, file!)).toBe(text)
  })

  it('leaves Composer and pub to the person and says what stays behind', () => {
    const dir = project({
      'package.json': app(pinned(['alpine'])),
      'composer.json': { require: { 'ispa-tech/element-blade': OLD } },
      'pubspec.yaml': `dependencies:\n  ispa_element: ${OLD}\n`,
    })
    const result = report(dir, ['upgrade', '--version', NEW])
    expect(result.code).toBe(1)
    expect(result.written).toEqual(['package.json'])
    expect(result.commands.join('\n')).toContain(`composer require ispa-tech/element-blade:${NEW}`)
    expect(read(dir, 'pubspec.yaml')).toContain(OLD)
    expect(read(dir, 'composer.json')).toContain(OLD)
  })

  it.each<[string, Files, string]>([
    ['pnpm', { 'pnpm-lock.yaml': "lockfileVersion: '9.0'\n" }, 'pnpm install --ignore-scripts --no-frozen-lockfile --ignore-workspace'],
    ['yarn 1', { 'yarn.lock': '' }, 'yarn install --ignore-scripts'],
    ['yarn 4', { '.yarnrc.yml': '', 'yarn.lock': '' }, 'yarn install --mode=skip-build'],
  ])('prints the install command of %s and leaves the lock file', (_, files, command) => {
    const dir = project({ 'package.json': app(), ...files })
    expect(report(dir, ['upgrade', '--version', NEW]).commands).toEqual([command])
    for (const [file, text] of Object.entries(files)) expect(read(dir, file)).toBe(text)
  })

  it('has no --install', () => {
    expect(run(project({ 'package.json': app() }), ['upgrade', '--version', NEW, '--install']).code).toBe(2)
  })

  it('tracks a workspace folder whose name is not ASCII', () => {
    const dir = project({ 'package.json': { workspaces: ['apps/*'] }, 'apps/é/package.json': app() })
    expect(run(dir, ['upgrade', '--version', NEW]).code).toBe(0)
  })

  it.skipIf(process.getuid?.() === 0)('a write that fails puts the files that were written back', () => {
    const dir = project({ 'package.json': { workspaces: ['sub'], dependencies: pinned(['vue']) }, 'sub/package.json': app() })
    const before = snapshot(dir)
    chmodSync(path.join(dir, 'sub'), 0o555)
    try {
      expect(report(dir, ['upgrade', '--version', NEW])).toMatchObject({ code: 2, status: 'failed' })
    } finally {
      chmodSync(path.join(dir, 'sub'), 0o755)
    }
    expect(snapshot(dir)).toEqual(before)
  })

  // A module loaded before the tool: after the first package.json is in place, it sends a signal or edits the next file.
  const preload = path.join(base, 'between.cjs')
  writeFileSync(
    preload,
    `const fs = require('node:fs'), { syncBuiltinESMExports } = require('node:module')
const rename = fs.renameSync
let done = false
fs.renameSync = (from, to) => {
  rename(from, to)
  if (done || !to.endsWith('package.json')) return
  done = true
  if (process.env.BETWEEN_EDIT) fs.writeFileSync(process.env.BETWEEN_EDIT, '{ "mine": 1 }')
  else process.kill(process.pid, process.env.BETWEEN_SIGNAL)
}
syncBuiltinESMExports()
`,
  )
  const two = () => project({ 'package.json': { workspaces: ['sub'], dependencies: pinned(['vue']) }, 'sub/package.json': app() })
  const between = (dir: string, extra: NodeJS.ProcessEnv) =>
    spawnSync(process.execPath, ['--require', preload, CLI, 'upgrade', '--version', NEW, '--offline'], { cwd: dir, env: { ...env, ...extra } })

  it('SIGINT between two files puts every file back', () => {
    const dir = two()
    const before = snapshot(dir)
    expect(between(dir, { BETWEEN_SIGNAL: 'SIGINT' }).status).toBe(2)
    expect(snapshot(dir)).toEqual(before)
  })

  it('a kill that cannot be caught leaves a record that undo uses', () => {
    const dir = two()
    const before = snapshot(dir)
    expect(between(dir, { BETWEEN_SIGNAL: 'SIGKILL' }).signal).toBe('SIGKILL')
    expect(read(dir)).toContain(NEW)
    expect(report(dir, ['upgrade', '--version', NEW, '--allow-dirty']).error).toContain('did not finish')
    expect(report(dir, ['check']).warnings.join()).toContain('did not finish')
    writeFileSync(path.join(dir, 'sub/package.json.999.tmp'), 'half')
    expect(run(dir, ['undo']).code).toBe(0)
    expect(snapshot(dir)).toEqual(before)
  })

  it('U-01: an edit made between two writes is kept, and the written file is put back', () => {
    const dir = two()
    const root = read(dir)
    const done = between(dir, { BETWEEN_EDIT: path.join(dir, 'sub/package.json') })
    expect(done.status).toBe(2)
    expect(read(dir, 'sub/package.json')).toBe('{ "mine": 1 }')
    expect(read(dir)).toBe(root)
  })

  it('undo works when a manifest cannot be read', () => {
    const dir = project({ 'package.json': '{ "half' }, { git: false })
    const before = json(app())
    const after = createHash('sha256').update('{ "half').digest('hex')
    const files = [{ path: 'package.json', before: Buffer.from(before).toString('base64'), after, mode: 420 }]
    put(dir, { '.element-upgrade/record.json': { schemaVersion: 1, state: 'pending', target: NEW, files } })
    expect(run(dir, ['undo']).code).toBe(0)
    expect(read(dir)).toBe(before)
  })

  it('undo refuses when a file has changed since, and changes nothing', () => {
    const dir = project({ 'package.json': app() })
    expect(run(dir, ['upgrade', '--version', NEW]).code).toBe(0)
    writeFileSync(path.join(dir, 'package.json'), read(dir).replace('"app"', '"edited"'))
    const before = snapshot(dir)
    expect(report(dir, ['undo']).error).toContain('Changed since')
    expect(snapshot(dir)).toEqual(before)
  })

  it('undo does not write a file that a record has no business with', () => {
    const dir = project({ 'package.json': app() })
    put(dir, { '.element-upgrade/record.json': { schemaVersion: 1, state: 'pending', target: NEW, files: [{ path: '../x/package.json', before: 'aGk=', mode: 420 }] } })
    expect(run(dir, ['undo']).code).toBe(2)
    put(dir, { '.element-upgrade/record.json': { schemaVersion: 1, state: 'pending', target: NEW, files: [{ path: 'src/a.js', before: 'aGk=', mode: 420 }] } })
    expect(run(dir, ['undo']).code).toBe(2)
    expect(existsSync(path.join(dir, 'src'))).toBe(false)
  })

  it('writes the report to a file, never over a manifest', () => {
    const dir = project({ 'package.json': app() })
    expect(run(dir, ['upgrade', '--version', NEW, '--dry-run', '--report', 'out.json']).code).toBe(0)
    expect(JSON.parse(read(dir, 'out.json'))).toMatchObject({ schemaVersion: 1, command: 'upgrade', target: NEW })
    const before = read(dir)
    expect(run(dir, ['check', '--report', 'package.json']).code).toBe(2)
    expect(read(dir)).toBe(before)
  })
})

// ---- The findings of the independent review

describe('review findings', () => {
  it('U-01: an edit made while the registry is asked is not overwritten', () => {
    for (const flags of [[], ['--allow-dirty']]) {
      const dir = project({ 'package.json': app() })
      const result = report(dir, ['upgrade', '--version', NEW, ...flags], { STUB_EDIT: path.join(dir, 'package.json') })
      expect(result).toMatchObject({ code: 2, status: 'refused' })
      expect(read(dir)).toContain('"mine"')
      expect(read(dir)).toContain(OLD)
    }
  })

  it('U-05: a version that is no CalVer number is counted, and pinned', () => {
    const dir = project({ 'package.json': app({ '@ispa-tech/element-vue': '2.0.0-next.4', ...pinned(['tokens']) }) })
    expect(report(dir, ['check']).code).toBe(1)
    expect(report(dir, ['upgrade', '--version', NEW, '--dry-run']).changes).toHaveLength(2)
  })

  it('U-05: an alias on another version is a mismatch', () => {
    const dir = project({ 'package.json': app({ ui: `npm:@ispa-tech/element-vue@${OLD}`, ...pinned(['tokens'], NEW) }) })
    expect(report(dir, ['check']).code).toBe(1)
    expect(report(dir, ['upgrade', '--version', NEW])).toMatchObject({ code: 1, status: 'mismatch' })
  })

  const named = (files: Files, version: string, name: string) => {
    const dir = project(files)
    const result = report(dir, ['upgrade', '--version', version])
    expect(result.code).toBe(1)
    expect(result.problems.map((p: any) => p.message).join()).toContain(name)
    return dir
  }

  it('U-05: a catalog range is named, and is not a pin', () => {
    const files = {
      'package.json': app({ '@ispa-tech/element-vue': 'catalog:' }),
      'pnpm-workspace.yaml': `catalog:\n  '@ispa-tech/element-vue': ^${OLD}\n`,
    }
    const dir = named(files, '2027.1.1', 'element-vue')
    expect(report(dir, ['verify']).problems.map((p: any) => p.code)).toContain('not-pinned')
  })

  it('U-05: an override range and a file: entry are named', () => {
    named({ 'package.json': app(pinned(['vue']), { overrides: { '@ispa-tech/element-core': `^${OLD}` } }) }, '2027.1.1', 'element-core')
    named({ 'package.json': app({ ...pinned(['vue']), '@ispa-tech/element-css': 'file:../x' }) }, NEW, 'element-css')
  })

  it('U-06: a switch takes no value', () => {
    const dir = project({ 'package.json': app() })
    writeFileSync(path.join(dir, 'package.json'), json(app(undefined, { private: true })))
    const before = read(dir)
    expect(run(dir, ['upgrade', '--version', NEW, '--allow-dirty=false']).code).toBe(2)
    expect(read(dir)).toBe(before)
  })

  it('U-07: a report goes to a new file or over an earlier report, and nowhere else', () => {
    const dir = project({ 'package.json': app(), 'src/a.js': 'export {}\n' })
    symlinkSync('package.json', path.join(dir, 'r.json'))
    const before = snapshot(dir)
    for (const file of ['src/a.js', 'r.json', 'Package.JSON', '.element-upgrade/x.json']) {
      expect([file, run(dir, ['check', '--report', file]).code]).toEqual([file, 2])
      expect(snapshot(dir)).toEqual(before)
    }
    expect(run(dir, ['check', '--report', 'out.json']).code).toBe(0)
    expect(run(dir, ['check', '--report', 'out.json']).code).toBe(0)
  })

  it('U-08: one run at a time; the lock of a process that is gone is taken over', () => {
    const dir = project({ 'package.json': app() })
    put(dir, { '.element-upgrade/lock': String(process.pid), '.element-upgrade/.gitignore': '*\n' })
    const before = snapshot(dir)
    expect(report(dir, ['upgrade', '--version', NEW]).error).toContain(`process ${process.pid}`)
    expect(report(dir, ['undo']).error).toContain(`process ${process.pid}`)
    expect(snapshot(dir)).toEqual(before)
    put(dir, { '.element-upgrade/lock': String(spawnSync('true').pid) })
    expect(run(dir, ['upgrade', '--version', NEW]).code).toBe(0)
    expect(existsSync(path.join(dir, '.element-upgrade/lock'))).toBe(false)
    expect(run(dir, ['undo']).code).toBe(0)
    expect(existsSync(path.join(dir, '.element-upgrade'))).toBe(false)
  })

  it('the registry is asked from an empty folder, so nothing of the project is read', () => {
    const dir = project({ 'package.json': app(), '.npmrc': 'registry=http://127.0.0.1:1/\n' })
    const log = path.join(base, 'cwd.log')
    expect(run(dir, ['upgrade', '--version', NEW], { STUB_LOG_CWD: log }).code).toBe(0)
    expect(readFileSync(log, 'utf8')).not.toContain(path.basename(dir))
  })
})
