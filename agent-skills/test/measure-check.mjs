#!/usr/bin/env node
// Runs `check` on code that was not written for it: the applications of examples/ and the pages of apps/docs.
//   node agent-skills/test/measure-check.mjs [--scan] [--unknown] [<extra .vue or .tsx file>...]
// Prints each finding above UNKNOWN, to be judged by a person, and the counts. The application runs in a copy with the packages of
// this repository as its installed ones, so the packages must be built.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const script = join(repo, 'agent-skills/shared/scripts/element-lookup.mjs')
const args = process.argv.slice(2)
const flags = args.filter((a) => a === '--scan')
const extra = args.filter((a) => !a.startsWith('--')).map((f) => resolve(f))
const scratch = mkdtempSync(join(tmpdir(), 'skill-check-'))
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }))

const SKIP = /(^|[\\/])(node_modules|dist|vendor|\.next|\.svelte-kit|screenshots)([\\/]|$)/
const version = JSON.parse(readFileSync(join(repo, 'packages/contracts/package.json'), 'utf8')).version
const filesOf = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (SKIP.test(e.name) ? [] : e.isDirectory() ? filesOf(join(dir, e.name)) : [join(dir, e.name)]))
const isPage = (file) => ['.vue', '.tsx', '.jsx', '.svelte', '.astro', '.html'].includes(extname(file)) || file.endsWith('.blade.php')

/** A copy of an application with node_modules made of links to this repository, for the adapters it names. */
function install(source, name) {
  const root = join(scratch, name)
  cpSync(source, root, { recursive: true, filter: (path) => !SKIP.test(relative(source, path)) })
  const modules = join(root, 'node_modules')
  mkdirSync(join(modules, '@ispa-tech'), { recursive: true })
  const text = filesOf(root).filter((f) => /\.(vue|[jt]sx?|svelte|astro|css|html|json|php)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n')
  for (const pkg of ['contracts', 'css', 'tokens', ...['vue', 'react', 'svelte', 'astro', 'html', 'alpine'].filter((a) => text.includes(`element-${a}`))])
    symlinkSync(join(repo, 'packages', pkg), join(modules, '@ispa-tech', `element-${pkg}`), 'junction')
  for (const [dep, from] of [['vue', 'packages/vue/node_modules/vue'], ['typescript', 'node_modules/typescript']]) if (existsSync(join(repo, from))) symlinkSync(join(repo, from), join(modules, dep), 'junction')
  if (text.includes('x-ispa::')) {
    mkdirSync(join(root, 'vendor/ispa-tech'), { recursive: true })
    symlinkSync(join(repo, 'packages/blade'), join(root, 'vendor/ispa-tech/element-blade'), 'junction')
    writeFileSync(join(root, 'composer.lock'), JSON.stringify({ packages: [{ name: 'ispa-tech/element-blade', version }] }))
  }
  if (!existsSync(join(root, 'package.json'))) writeFileSync(join(root, 'package.json'), '{}')
  return root
}

const total = { files: 0, tags: 0, ERROR: 0, WARN: 0, SUGGESTION: 0, UNKNOWN: 0, project: 0 }
function measure(name, root, files) {
  const count = { files: files.length, tags: 0, ERROR: 0, WARN: 0, SUGGESTION: 0, UNKNOWN: 0, project: 0 }
  const shown = []
  const { stdout, stderr } = spawnSync(process.execPath, [script, 'check', ...files.map((f) => relative(root, f)), '--root', root, ...flags], { encoding: 'utf8', maxBuffer: 1e8 })
  if (stderr) shown.push(stderr)
  for (const line of stdout.split('\n')) {
    const level = line.match(/:\d+ (ERROR|WARN|SUGGESTION|UNKNOWN) /)?.[1]
    if (level) { count[level]++; if (level !== 'UNKNOWN' || args.includes('--unknown')) shown.push(line) }
    else if (line.startsWith('project ')) { count.project++; shown.push(line) }
    else count.tags += Number(line.match(/: (\d+) (?:component tags|tags and classes|imports) checked/)?.[1] ?? 0)
  }
  for (const key of Object.keys(total)) total[key] += count[key]
  console.log(`${name}: ${Object.entries(count).map(([k, v]) => `${v} ${k}`).join(', ')}`)
  for (const line of shown) console.log(`  ${line.replace(scratch, '')}`)
}

for (const name of readdirSync(join(repo, 'examples'))) {
  const root = install(join(repo, 'examples', name), name)
  const files = filesOf(root).filter(isPage)
  if (files.length) measure(`examples/${name}`, root, files)
}
const docs = install(join(repo, 'apps/docs'), 'docs')
const pages = filesOf(docs).filter((f) => isPage(f) && extname(f) !== '.html')
for (let i = 0; i < pages.length; i += 150) measure(`apps/docs, part ${i / 150 + 1}`, docs, pages.slice(i, i + 150))
for (const file of extra) {
  const root = install(join(repo, 'examples/vue-admin-list'), `extra-${basename(file, extname(file))}-${total.files}`)
  cpSync(file, join(root, 'src', basename(file)))
  measure(file, root, [join(root, 'src', basename(file))])
}
console.log(`total: ${Object.entries(total).map(([k, v]) => `${v} ${k}`).join(', ')}`)
