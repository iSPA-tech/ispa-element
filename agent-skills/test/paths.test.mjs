// Path and line end handling. The Windows forms are tried with `path.win32`; nothing here ran on Windows.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, posix, win32 } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { findUp, pathArg, shownPath } from '../shared/scripts/paths.mjs'
import { lookup, project, published, put, repo, version } from './helpers.mjs'

test('win32: a file inside the project is named from it, with backslashes, and one outside in full', () => {
  const root = 'C:\\Users\\a person\\shop'
  assert.equal(shownPath(root, `${root}\\node_modules\\x\\a.d.ts`, win32), 'node_modules\\x\\a.d.ts')
  assert.equal(shownPath(root, 'C:\\Users\\a person\\shop-old\\a.d.ts', win32), 'C:\\Users\\a person\\shop-old\\a.d.ts')
  assert.equal(shownPath(root, 'D:\\store\\a.d.ts', win32), 'D:\\store\\a.d.ts')
  // Windows compares paths without case.
  assert.equal(shownPath(root, 'c:\\users\\A PERSON\\shop\\a.d.ts', win32), 'a.d.ts')
  assert.equal(shownPath('/srv/shop', '/srv/shop/..data/a', posix), '..data/a')
})

test('win32: the search upwards ends at a drive root and at a share root', () => {
  const seen = []
  const never = (path) => (seen.push(path), false)
  assert.equal(findUp('C:\\a\\b', 'node_modules/@ispa-tech/element-vue/package.json', win32, never), null)
  assert.equal(seen.at(-1), 'C:\\node_modules\\@ispa-tech\\element-vue\\package.json')
  assert.equal(findUp('\\\\host\\share\\a', 'package.json', win32, never), null)
  assert.equal(seen.at(-1), '\\\\host\\share\\package.json')
  assert.equal(findUp('D:\\a\\b', 'composer.json', win32, (path) => path === 'D:\\composer.json'), 'D:\\composer.json')
})

test('a project and a file in folders with spaces, given as paths and as file: URLs', () => {
  const root = project({ adapters: { vue: version } })
  const moved = `${root} with spaces`
  renameSync(root, moved)
  put(moved, 'my pages/A page.vue', '<template><IModal /></template>\n')
  const checked = lookup(moved, 'check', 'my pages/A page.vue')
  assert.equal(checked.code, 0, checked.err)
  assert.match(checked.out, /^my pages\/A page\.vue: 1 component tags checked/m)
  const url = pathToFileURL(moved).href
  assert.equal(pathArg(url), moved)
  assert.equal(lookup(url, 'check', pathToFileURL(join(moved, 'my pages/A page.vue')).href).code, 0)
})

test('files with CRLF line ends and a byte order mark are read as others', () => {
  const windows = (text) => `\uFEFF${text.replace(/\n/g, '\r\n')}`
  const root = project({ adapters: { vue: version } })
  put(root, 'package.json', windows(JSON.stringify({ dependencies: {} }, null, 2)))
  put(root, 'A.vue', windows('<template>\n<IButton\n  variant="primry"\n/>\n</template>\n'))
  const checked = lookup(root, 'check', 'A.vue')
  assert.match(checked.out, /A\.vue:3 ERROR <IButton> variant="primry"/, checked.err)
  // The contract files of the registry are parsed by their line ends.
  const contracts = join(root, 'crlf-contracts')
  cpSync(published, contracts, { recursive: true })
  const drawer = join(contracts, 'components/drawer.md')
  writeFileSync(drawer, windows(readFileSync(drawer, 'utf8')))
  const out = lookup(root, 'contract', 'drawer', '--contracts', contracts)
  assert.match(out.out, /placement: \{ type: string/, out.err)
  assert.ok(!out.out.includes('motion:'), out.out)
})

test('the build runs from a folder with spaces, and reads CRLF sources as the same wrappers', () => {
  const base = `${project()} build here`
  for (const part of ['agent-skills/build.mjs', 'agent-skills/shared', 'agent-skills/claude', 'agent-skills/codex', '.claude-plugin', '.agents', 'packages/contracts/package.json'])
    cpSync(join(repo, part), join(base, part), { recursive: true })
  const skill = join(base, 'agent-skills/shared/SKILL.md')
  writeFileSync(skill, readFileSync(skill, 'utf8').replace(/\n/g, '\r\n'))
  const run = spawnSync(process.execPath, [join(base, 'agent-skills/build.mjs'), '--check'], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
})
