#!/usr/bin/env node
// Does every import line of the component registry work against installed packages (npm versions or local tarballs)?
//
//   node scripts/registry-import-check.mjs <project folder> [--registry <dir>]
//
// <project folder> has node_modules with the iSPA Element packages; the registry is read from the installed contracts package
// unless --registry says otherwise. Checked: each import line of each entry and of its example (the names are exported by the
// file that the package's `exports` gives, for the code and for the types), each stylesheet and the class in it, each custom
// element, the manifest (file hashes, installed versions), and for Vue, React and Svelte each prop and event of an entry against the types
// of the installed component; an Astro component is shipped as source, so the names are looked up in its text. Blade views are rendered when the folder is a Laravel
// application with ispa-tech/element-blade installed; otherwise they are reported as not checked.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import ts from 'typescript'

const [folderArg, flag, registryArg] = process.argv.slice(2)
if (!folderArg || (flag && flag !== '--registry')) {
  console.error('Usage: registry-import-check.mjs <project folder> [--registry <dir>]')
  process.exit(2)
}
const folder = path.resolve(folderArg)
const modules = path.join(folder, 'node_modules')
const contracts = path.join(modules, '@ispa-tech/element-contracts')
const registry = path.resolve(registryArg ?? path.join(contracts, 'registry'))
if (!existsSync(path.join(registry, 'index.json'))) {
  console.error(`No registry in ${registry}`)
  process.exit(2)
}

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const failures = []
const counts = { imports: 0, names: 0, styles: 0, tags: 0, hashes: 0, versions: 0, blade: 0, bladeNotChecked: 0, withoutExample: 0, typed: 0, typedNames: 0, typesNotChecked: 0, source: 0 }
const fail = (where, message) => failures.push(`${where}: ${message}`)

/** The file that `exports` of the installed package gives for a specifier, under the first condition that matches. */
function resolve(specifier, conditions) {
  const parts = specifier.split('/')
  const name = parts.slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
  const dir = path.join(modules, name)
  if (!existsSync(path.join(dir, 'package.json'))) return { error: `${name} is not installed` }
  const subpath = `.${specifier.slice(name.length)}`
  const { exports } = json(path.join(dir, 'package.json'))
  const map = typeof exports === 'string' ? { '.': exports } : exports
  let target = map?.[subpath]
  if (target === undefined) {
    for (const [key, value] of Object.entries(map ?? {})) {
      const [head, tail] = key.split('*')
      if (tail === undefined || !subpath.startsWith(head) || !subpath.endsWith(tail)) continue
      const middle = subpath.slice(head.length, subpath.length - tail.length)
      target = JSON.parse(JSON.stringify(value).replaceAll('*', middle))
      break
    }
  }
  while (target && typeof target === 'object') target = target[conditions.find((one) => one in target)]
  if (!target) return { error: `${specifier} is not in the exports of ${name}` }
  const file = path.join(dir, target)
  return existsSync(file) ? { file } : { error: `${specifier} points at ${target}, which is not in the package` }
}

const moduleFile = (from, specifier) => {
  const base = path.resolve(path.dirname(from), specifier)
  const stem = base.replace(/\.js$/, '')
  return [base, `${stem}.d.ts`, `${base}.d.ts`, `${base}.ts`, `${base}.js`, path.join(base, 'index.d.ts'), path.join(base, 'index.ts'), path.join(base, 'index.js')]
    .find((file) => existsSync(file) && statSync(file).isFile())
}

const known = new Map()
/** The names a module exports, `export * from` included. A re-export of a file that is not there does not count. */
function exportsOf(file) {
  if (known.has(file)) return known.get(file)
  const names = new Set()
  known.set(file, names)
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true, /\.[mc]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS)
  for (const statement of tree.statements) {
    if (ts.isExportDeclaration(statement)) {
      const from = statement.moduleSpecifier?.text
      const target = from?.startsWith('.') ? moduleFile(file, from) : undefined
      if (from?.startsWith('.') && !target) continue
      if (statement.exportClause && ts.isNamedExports(statement.exportClause)) for (const one of statement.exportClause.elements) names.add(one.name.text)
      else if (target) for (const name of exportsOf(target)) names.add(name)
    } else if (ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((one) => one.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(statement)) for (const one of statement.declarationList.declarations) names.add(one.name.getText(tree))
      else if (statement.name) names.add(statement.name.text)
    }
  }
  return names
}

const RUNTIME = ['svelte', 'import', 'default']
const TYPES = ['types', ...RUNTIME]

/** Every `import` of an iSPA Element package in a piece of code. */
function checkImports(where, code) {
  for (const [, clause, specifier] of code.matchAll(/^\s*import\s+(?:(type\s+)?(?:\{[^}]*\}|[\w$]+)\s+from\s+)?'(@ispa-tech\/[^']+)'/gm).map((match) => [match[0], match[0], match[2]])) {
    counts.imports++
    const runtime = resolve(specifier, RUNTIME)
    if (runtime.error) {
      fail(where, runtime.error)
      continue
    }
    const wanted = (clause.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map((one) => one.trim().split(/\s+as\s+/)[0]).filter(Boolean)
    if (!wanted.length) continue
    const types = resolve(specifier, TYPES)
    for (const file of new Set([runtime.file, types.file].filter(Boolean))) {
      const has = exportsOf(file)
      for (const name of wanted) if (!has.has(name)) fail(where, `${specifier} does not export ${name} (${path.relative(modules, file)})`)
    }
    counts.names += wanted.length
  }
}

const packageCode = new Map()
function codeOf(name) {
  if (!packageCode.has(name)) {
    const dir = path.join(modules, name)
    packageCode.set(name, existsSync(dir) ? globSync('{dist,src}/**/*.{js,ts}', { cwd: dir }).map((file) => readFileSync(path.join(dir, file), 'utf8')).join('\n') : '')
  }
  return packageCode.get(name)
}

const index = json(path.join(registry, 'index.json'))
const blade = []
const typed = []
for (const component of index.components)
  for (const [adapter, place] of Object.entries(component.adapters)) {
    const where = place.detail
    const detail = json(path.join(registry, place.detail))
    if (detail.status === 'missing') continue
    if (adapter === 'blade') {
      if (detail.example) blade.push({ where, code: detail.example.code, use: detail.use })
      else counts.withoutExample++
      continue
    }
    if (detail.import) checkImports(where, detail.import)
    if (detail.example) checkImports(`${where} example`, detail.example.code)
    else counts.withoutExample++
    if (['vue', 'react', 'svelte'].includes(adapter)) typed.push({ where, adapter, detail })
    if (adapter === 'astro') {
      const file = path.join(modules, detail.package, detail.source.file.replace(/^packages\/astro\//, ''))
      if (!existsSync(file)) fail(where, `${path.relative(modules, file)} is not in the package`)
      else {
        // The props of a picker are in the file that the four share.
        const code = [file, path.join(path.dirname(file), '../picker-field.astro')].map((one) => readFileSync(one, 'utf8')).join('\n')
        for (const name of detail.api.props) if (!code.includes(name)) fail(where, `the packed component has no ${name}`)
        counts.source++
      }
    }
    if (detail.styles) {
      counts.styles++
      const sheet = resolve(detail.styles, RUNTIME)
      if (sheet.error) fail(where, sheet.error)
      else if (detail.source.class && !readFileSync(sheet.file, 'utf8').includes(`.${detail.source.class}`)) fail(where, `.${detail.source.class} is not in ${detail.styles}`)
    }
    if (detail.source.tag) {
      counts.tags++
      if (!codeOf(detail.package).includes(detail.source.tag)) fail(where, `${detail.package} does not define ${detail.source.tag}`)
    }
  }

/** The props that the types of an installed component accept, by a probe that the type checker reads. */
function checkTypes() {
  const probe = path.join(folder, 'registry-probe.ts')
  const id = (one) => `${one.adapter}_${one.detail.name.replaceAll('-', '_')}`
  const present = typed.filter((one) => existsSync(path.join(modules, one.detail.package)))
  counts.typesNotChecked = typed.length - present.length
  const code = [
    ...(present.some((one) => one.adapter === 'react') ? ["import type { ComponentProps as ReactProps } from 'react'"] : []),
    ...(present.some((one) => one.adapter === 'svelte') ? ["import type { ComponentProps as SvelteProps } from 'svelte'"] : []),
    ...present.map((one) => `import { ${one.detail.source.export} as ${id(one)} } from '${one.detail.package}'`),
    ...present.map((one) => `export type T_${id(one)} = ${one.adapter === 'vue' ? `InstanceType<typeof ${id(one)}>['$props']` : `${one.adapter === 'react' ? 'React' : 'Svelte'}Props<typeof ${id(one)}>`}`),
  ].join('\n')
  const options = { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ESNext, customConditions: ['svelte'], strict: true, skipLibCheck: true, noEmit: true, types: [] }
  const host = ts.createCompilerHost(options)
  const { getSourceFile, fileExists, readFile } = host
  host.fileExists = (file) => file === probe || fileExists(file)
  host.readFile = (file) => (file === probe ? code : readFile(file))
  host.getSourceFile = (file, ...rest) => (file === probe ? ts.createSourceFile(file, code, ts.ScriptTarget.ESNext, true) : getSourceFile(file, ...rest))
  const program = ts.createProgram([probe], options, host)
  const checker = program.getTypeChecker()
  const types = new Map(program.getSourceFile(probe).statements.filter(ts.isTypeAliasDeclaration).map((one) => [one.name.text, checker.getTypeAtLocation(one.name)]))
  for (const one of present) {
    const type = types.get(`T_${id(one)}`)
    if (!type || type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Never)) {
      fail(one.where, 'the props of the installed component could not be read')
      continue
    }
    const names = new Set((type.isUnion() ? type.types : [type]).flatMap((part) => checker.getPropertiesOfType(part)).map((symbol) => symbol.name))
    const events = one.adapter === 'vue' ? one.detail.api.events.map((event) => `on${event[0].toUpperCase()}${event.slice(1)}`) : one.detail.api.events
    for (const name of [...one.detail.api.props, ...events]) {
      counts.typedNames++
      if (!names.has(name)) fail(one.where, `the types of the installed component have no ${name}`)
    }
    counts.typed++
  }
}
checkTypes()

const manifestFile = path.join(contracts, 'registry-manifest.json')
let source = null
if (!registryArg) {
  if (!existsSync(manifestFile)) fail('registry-manifest.json', 'not in the installed contracts package')
  else {
    const manifest = json(manifestFile)
    source = manifest.source
    for (const [name, hash] of Object.entries(manifest.files)) {
      counts.hashes++
      const file = path.join(registry, name)
      if (!existsSync(file) || createHash('sha256').update(readFileSync(file)).digest('hex') !== hash) fail('registry-manifest.json', `${name} differs from its hash`)
    }
    const shipped = globSync('**/*.json', { cwd: registry }).length
    if (shipped !== counts.hashes) fail('registry-manifest.json', `${counts.hashes} hashes for ${shipped} files`)
    for (const [name, version] of Object.entries(manifest.packages)) {
      const installed = path.join(modules, name, 'package.json')
      if (!name.startsWith('@ispa-tech/') || !existsSync(installed)) continue
      counts.versions++
      if (json(installed).version !== version) fail('registry-manifest.json', `${name} is ${json(installed).version}, the manifest says ${version}`)
    }
  }
}

if (existsSync(path.join(folder, 'artisan')) && existsSync(path.join(folder, 'vendor/ispa-tech/element-blade'))) {
  const work = mkdtempSync(path.join(tmpdir(), 'registry-blade-'))
  writeFileSync(path.join(work, 'examples.json'), JSON.stringify(blade))
  writeFileSync(path.join(work, 'render.php'), `<?php
require $argv[1].'/vendor/autoload.php';
$app = require $argv[1].'/bootstrap/app.php';
$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
config(['view.compiled' => __DIR__]);
foreach (json_decode(file_get_contents($argv[2]), true) as $one) {
    try {
        $html = Illuminate\\Support\\Facades\\Blade::render($one['code'], ['errors' => new Illuminate\\Support\\ViewErrorBag()]);
        $tag = trim($one['use'], '<>');
        if (! str_contains($one['code'], '<'.$tag)) echo "{$one['where']}: the example does not use {$tag}\\n";
        elseif (str_contains($html, '<x-') || trim($html) === '') echo "{$one['where']}: not compiled\\n";
        else echo "ok\\n";
    } catch (Throwable $e) {
        echo "{$one['where']}: ".str_replace("\\n", ' ', $e->getMessage())."\\n";
    }
}
`)
  const lines = execFileSync('php', [path.join(work, 'render.php'), folder, path.join(work, 'examples.json')], { encoding: 'utf8' }).trim().split('\n')
  rmSync(work, { recursive: true, force: true })
  counts.blade = lines.filter((line) => line === 'ok').length
  for (const line of lines) if (line !== 'ok') failures.push(line)
  if (lines.length !== blade.length) fail('blade', `${lines.length} answers for ${blade.length} examples`)
} else counts.bladeNotChecked = blade.length

for (const line of failures) console.error(line)
console.log(
  `imports ${counts.imports} (names ${counts.names}), stylesheets ${counts.styles}, custom elements ${counts.tags}, manifest hashes ${counts.hashes}, ` +
    `versions ${counts.versions}, Blade rendered ${counts.blade}, Blade not checked ${counts.bladeNotChecked}, ` +
    `components against installed types ${counts.typed} (names ${counts.typedNames}, not checked ${counts.typesNotChecked}), Astro sources ${counts.source}, entries without an example ${counts.withoutExample}, failures ${failures.length}`,
)
if (source) console.log(`built from commit ${source.commit ?? 'unknown'}${source.dirty ? ' with uncommitted changes' : ''}`)
process.exitCode = failures.length ? 1 : counts.imports ? 0 : 2
