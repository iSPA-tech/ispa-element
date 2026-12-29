#!/usr/bin/env node
/*
 * Chooses which iSPA Element packages this app runs on.
 *
 *   npm run packages -- npm 2026.12.18        the released packages
 *   npm run packages -- checkout ../..        builds and packs a checkout of the repository, then installs the tarballs
 *   npm run packages -- folder .packages/v2   installs tarballs that are already there
 *
 * The tarballs of a checkout go to .packages/<name of its folder>, or to the folder given as a third argument. package.json and
 * package-lock.json stay as they are: the packages are installed with --no-save. At the end the script compares the installed files with
 * the tarballs, because npm sees the same version number in a release and in a checkout.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const NAMES = ['core', 'tokens', 'vue']
const app = path.resolve(import.meta.dirname, '..')
const [source, target, out] = process.argv.slice(2)
const run = (command, args, cwd = app) => execFileSync(command, args, { cwd, stdio: 'inherit' })
const fail = (message) => {
  console.error(message)
  process.exit(1)
}
if (!['npm', 'checkout', 'folder'].includes(source) || !target) fail('Usage: use-packages.mjs npm <version> | checkout <path> [folder] | folder <path>')

/** Every file under a folder with a hash of its content. */
const hashes = (dir) =>
  Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .map((file) => [path.relative(dir, file), createHash('sha256').update(readFileSync(file)).digest('hex')])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )

let folder
if (source === 'checkout') {
  const checkout = path.resolve(target)
  folder = path.resolve(out ?? path.join(app, '.packages', path.basename(checkout)))
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  const packages = NAMES.map((name) => path.join(checkout, 'packages', name))
  run('pnpm', [...NAMES.flatMap((name) => ['--filter', `@ispa-tech/element-${name}`]), '--if-present', 'build'], checkout)
  for (const dir of packages) run('pnpm', ['pack', '--pack-destination', folder], dir)
}
if (source === 'folder') folder = path.resolve(target)

const tarballs = folder && NAMES.map((name) => {
  const found = readdirSync(folder).filter((file) => file.startsWith(`ispa-tech-element-${name}-`) && file.endsWith('.tgz'))
  if (found.length !== 1) fail(`${folder} must hold one tarball of element-${name}, it holds ${found.length}`)
  return path.join(folder, found[0])
})

// What is installed now may have the same version number; npm would keep it.
for (const old of ['@ispa-tech', '.package-lock.json', '.vite']) rmSync(path.join(app, 'node_modules', old), { recursive: true, force: true })
run('npm', ['install', '--no-save', '--no-audit', '--no-fund', ...(tarballs ?? NAMES.map((name) => `@ispa-tech/element-${name}@${target}`))])

const installed = (name) => path.join(app, 'node_modules/@ispa-tech', `element-${name}`)
if (existsSync(path.join(installed('vue'), 'node_modules'))) fail('element-vue brought a second element-core with it')
tarballs?.forEach((tarball, i) => {
  const unpacked = mkdtempSync(path.join(tmpdir(), 'element-package-'))
  execFileSync('tar', ['-xzf', tarball, '-C', unpacked])
  const same = JSON.stringify(hashes(path.join(unpacked, 'package'))) === JSON.stringify(hashes(installed(NAMES[i])))
  rmSync(unpacked, { recursive: true, force: true })
  if (!same) fail(`The installed element-${NAMES[i]} is not the one of ${tarball}`)
})
for (const name of NAMES) console.log(`element-${name} ${JSON.parse(readFileSync(path.join(installed(name), 'package.json'), 'utf8')).version} from ${folder ?? 'npm'}`)
