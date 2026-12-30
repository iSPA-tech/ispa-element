#!/usr/bin/env node
// Looks up the iSPA Element API of the version that a project has installed. Node 20 or later, no dependencies, reads only.
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { rank, vocabulary } from './find.mjs'
import { baseName, closure, declared, exportsOf, importLine, namedIn, origin, outside, printTypes, SHORT, sized, typeLine } from './named-types.mjs'
import { parsedTags } from './parsers.mjs'
import { match, pattern } from './patterns.mjs'
import { findUp, pathArg, shownPath, textOf } from './paths.mjs'
import { projectFindings } from './project-check.mjs'

const HELP = `element-lookup <command> [options]

  adapters                        frameworks, installed @ispa-tech packages and the registry that matches them
  setup                           install and configuration steps of one adapter (newer registries)
  list [--group g] [--grep word]  components: names by group, or one line each for a group or a search
  find "<need>"                   components for a need in English or Vietnamese, what the adapter has, and what to use when it has none
  pattern [id|"<need>"]           tested source to copy for a screen behaviour (login, record dialog, filters); with an id and
                                  --adapter vue|react|blade prints the source
  map <component> [name] --from a --to b
                                  what a name of one adapter is called in another, from the registry's mapping only
  show <component...>             the adapter's own API. --compact, --only props,events,slots,methods,functions,models,types,import,examples,
                                  --prop <name> (with every type it refers to), --field <name>;
                                  --example, --notes, --contract and --section <name> print that part alone (the last three: the Vue-style contract)
  type <Name> [component]         one named type, what it refers to, and whether it can be imported. --all lifts the size limit
  types <component>               the props as the installed package declares them
  contract <component> [--body]   the component contract, which describes the Vue API
  check <file...>                 names, values, imports and events in source files, and the styles and scripts of the project, as error,
                                  warning, suggestion or unknown. --scan does not use the project's own compiler
  mistakes [component|id]         known mistakes of the adapter; with an id the wrong and the right example

Options: --adapter vue|react|svelte|html|astro|blade   --root <project folder>   --contracts <element-contracts folder>`

const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const FRAMEWORKS = ['vue', 'nuxt', 'react', 'next', 'svelte', '@sveltejs/kit', 'astro', 'alpinejs', 'tailwindcss', 'typescript']
// Fields of a detail file that `show` prints itself. Any other field is listed by name, so that a newer registry stays readable.
const KNOWN_FIELDS = new Set(['schema', 'name', 'adapter', 'group', 'status', 'package', 'import', 'use', 'styles', 'source', 'api', 'signatures',
  'exports', 'states', 'adapters', 'mapping', 'examples', 'setup', 'aliases', 'unsupported_values', 'example', 'gate_examples', 'used_by', 'contract', 'deprecated', 'dependencies', 'reason'])
const NATIVE = new Set(('popovertarget popovertargetaction accept action alt autocapitalize autocomplete autofocus checked class cols command commandfor closedby dir disabled download draggable ' +
  'enctype enterkeyhint for form height hidden href id inputmode key lang list loading max maxlength method min minlength multiple name novalidate open ' +
  'pattern placeholder popover popovertarget readonly ref rel required role rows selected size spellcheck src step style tabindex target title type value width ' +
  'classname htmlfor defaultvalue defaultchecked slot is part translate accesskey contenteditable nonce itemprop itemscope ' +
  'suppresshydrationwarning dangerouslysetinnerhtml').split(' '))
const DOM_EVENTS = new Set(('click dblclick mousedown mouseup mouseenter mouseleave mousemove mouseover mouseout pointerdown pointerup pointerenter pointerleave ' +
  'keydown keyup keypress focus blur focusin focusout input change submit reset paste copy cut scroll wheel touchstart touchend touchmove contextmenu ' +
  'drag dragstart dragend dragover dragenter dragleave drop animationend transitionend compositionstart compositionend invalid select').split(' '))
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '))

class Fail extends Error {}

const json = (file) => JSON.parse(textOf(file))
const readJson = (file) => (existsSync(file) ? json(file) : null)
const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const pascal = (name) => camel(`-${name}`)
// 'IFormItem', 'i-form-item', 'x-ispa::form-item' and 'form-item' all name the contract 'form-item'.
const componentName = (text) => kebab(text.replace(/^<|\/?>$/g, '').replace(/^x-ispa::/, '').replace(/^I(?=[A-Z])/, '')).replace(/^i-/, '')

function parseArgs(argv) {
  const options = { _: [] }
  const valued = new Set(['adapter', 'root', 'contracts', 'grep', 'field', 'group', 'only', 'prop', 'section', 'from', 'to'])
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { options._.push(argv[i]); continue }
    const name = argv[i].slice(2)
    if (valued.has(name)) {
      if (argv[i + 1] === undefined) throw new Fail(`--${name} needs a value`)
      options[name] = argv[++i]
    } else options[name] = true
  }
  for (const key of ['adapter', 'from', 'to'])
    if (options[key] && !ADAPTERS.includes(options[key])) throw new Fail(`unknown adapter "${options[key]}"; use one of ${ADAPTERS.join(', ')}`)
  return options
}

function project(options) {
  const root = resolve(pathArg(options.root) ?? '.')
  const packageFile = findUp(root, 'package.json')
  const composerFile = findUp(root, 'composer.json')
  const pkg = packageFile ? json(packageFile) : {}
  const composer = composerFile ? json(composerFile) : {}
  const declared = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies }
  const npmDir = (name) => { const file = findUp(root, join('node_modules', name, 'package.json')); return file && dirname(file) }
  const installed = {}
  for (const adapter of ADAPTERS.filter((a) => a !== 'blade')) {
    const dir = npmDir(`@ispa-tech/element-${adapter}`)
    if (dir) installed[adapter] = { dir, version: json(join(dir, 'package.json')).version, name: `@ispa-tech/element-${adapter}` }
  }
  // Blade comes through Composer. The lock file has the number; the views are in vendor.
  const lockFile = findUp(root, 'composer.lock')
  const lock = lockFile ? json(lockFile) : {}
  const composerPackages = [...(lock.packages ?? []), ...(lock['packages-dev'] ?? [])]
  const locked = (name) => composerPackages.find((p) => p.name === name)?.version?.replace(/^v/, '')
  const bladeViews = findUp(root, 'vendor/ispa-tech/element-blade/resources/views/components')
  if (bladeViews || locked('ispa-tech/element-blade'))
    installed.blade = { dir: bladeViews && resolve(bladeViews, '../../..'), views: bladeViews, version: locked('ispa-tech/element-blade') ?? null, name: 'ispa-tech/element-blade' }
  return { root, pkg, composer, declared, installed, npmDir, locked }
}

/** The verification state of one group of an entry (`states.<group>`), where the registry records one. */
const stateOf = (d, group) => d?.states?.[group]?.state
const why = (d, group) => (d?.states?.[group]?.reason ? `: ${d.states[group].reason}` : '')
const SOUND = ['verified', 'extracted']

/** Only then may `check` call a name of this group wrong for good: its list was read, and it was compared with the contract. */
const trusted = (d, group) => SOUND.includes(stateOf(d, group)) && SOUND.includes(stateOf(d, 'comparison')) && Array.isArray(d.api?.missing?.[group])

const SUFFIX = { vue: ['dist', '.vue.d.ts'], react: ['dist', '.d.ts'], svelte: ['dist', '.svelte.d.ts'], astro: ['src', '.astro'] }

/** The file of the installed package that says what a component really accepts. */
function declarations(proj, adapter, name) {
  const p = proj.installed[adapter]
  if (!p?.dir) return `the source of the ${adapter} package (not installed here)`
  if (adapter === 'blade') return p.views && existsSync(join(p.views, `${name}.blade.php`)) ? join(p.views, `${name}.blade.php`) : p.dir
  const [folder, suffix] = SUFFIX[adapter] ?? []
  return (folder && walk(join(p.dir, folder), `i-${name}${suffix}`)) || join(p.dir, 'dist')
}

/** The contracts package of the project, or what to do when it is not there. Nothing is read before it is asked for. */
function registry(options, proj) {
  const given = pathArg(options.contracts ?? process.env.ISPA_ELEMENT_CONTRACTS)
  const dir = given ? resolve(given) : proj.npmDir('@ispa-tech/element-contracts')
  if (given && !existsSync(join(dir, 'package.json'))) throw new Fail(`no @ispa-tech/element-contracts at ${dir}`)
  const once = (read) => { let value; return () => (value === undefined ? (value = read()) : value) }
  const at = (path) => (dir ? readJson(join(dir, path)) : null)
  const reg = {
    dir,
    version: dir ? json(join(dir, 'package.json')).version : null,
    catalog: once(() => at('registry/catalog.json')),
    index: once(() => at('registry/index.json')),
    lookup: once(() => at('registry/lookup.json')),
    manifest: once(() => at('registry-manifest.json')),
    contracts: once(() => (dir && existsSync(join(dir, 'components')) ? readdirSync(join(dir, 'components')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : [])),
    // The file of one component and adapter is read directly: its path is fixed, so no list has to be loaded first.
    detail: (name, adapter) => (/^[a-z][a-z0-9-]*$/.test(name) ? at(`registry/${adapter}/${name}.json`) : null),
    /** Whether the contracts describe another number than the installed adapter. */
    mismatch: (adapter) => Boolean(dir && proj.installed[adapter]?.version && proj.installed[adapter].version !== json(join(dir, 'package.json')).version),
  }
  return reg
}

function installHint(version) {
  const exact = `@ispa-tech/element-contracts@${version ?? '<the adapter version>'}`
  return [`It is optional and only read during development; never add it to the runtime dependencies.`,
    `  npm install --save-dev ${exact}     (changes package.json: ask first)`,
    `  npm install --prefix <tmp folder> ${exact}     (leaves the project alone; then pass --contracts <tmp folder>/node_modules/@ispa-tech/element-contracts)`].join('\n')
}

const absent = (version) => `@ispa-tech/element-contracts is not installed. ${installHint(version)}`

function versionWarnings(reg, proj, only) {
  if (!reg.dir) return []
  return Object.entries(proj.installed).filter(([adapter]) => (!only || adapter === only) && reg.mismatch(adapter))
    .map(([adapter, p]) => `WARNING: ${adapter} ${p.version} is installed but the contracts are ${reg.version}. The installed package is the evidence; get the contracts of ${p.version}.\n${installHint(p.version)}`)
}

/** Every component the registry knows, from the catalog when it has one, else from the index. */
function components(reg, useIndex = false) {
  const catalog = useIndex ? null : reg.catalog()
  if (catalog?.groups) {
    return Object.entries(catalog.groups).flatMap(([group, entries]) => Object.entries(entries).map(([name, entry]) =>
      ({ ...entry, name, group, adapters: Object.fromEntries(String(entry.in ?? '').split(' ').filter(Boolean).map((a) => [a, 'in'])) })))
  }
  return (reg.index()?.components ?? []).map((c) => ({ ...c, adapters: Object.fromEntries(Object.entries(c.adapters ?? {}).map(([a, v]) => [a, v.status])) }))
}

// Everything in an entry that is text can be searched: name, group, summary and whatever a newer registry adds (aliases, capabilities).
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.entries(value).flatMap(([key, v]) => (key === 'adapters' || key === 'in' ? [] : textsOf(v))) : [])

function search(reg, word) {
  const found = (list) => list.filter((c) => textsOf(c).join(' ').toLowerCase().includes(word))
  const first = found(components(reg))
  return first.length || !reg.catalog() ? first : found(components(reg, true))
}

/** What `lookup.json` says a name stands for: an export, a function, an object or a name of another library. */
function lookupHits(reg, text) {
  const names = reg.lookup()?.names
  if (!names) return []
  const key = Object.hasOwn(names, text) ? text : Object.keys(names).find((k) => k.toLowerCase() === text.toLowerCase())
  return key ? names[key] : []
}

/** The component that a name or a lookup alias stands for. */
function resolveName(reg, text, adapter) {
  const name = componentName(text)
  if (!reg.dir || ADAPTERS.some((a) => existsSync(join(reg.dir, 'registry', a, `${name}.json`))) || reg.contracts().includes(name)) return name
  const named = lookupHits(reg, text)
  if (named.length) return (named.find((h) => h.in?.split(' ').includes(adapter)) ?? named[0]).component
  const lower = text.toLowerCase()
  const match = [...components(reg), ...components(reg, true)].find((c) =>
    [c.aliases, c.lookup_aliases].flat().some((a) => typeof a === 'string' && (a.toLowerCase() === lower || a.toLowerCase() === name)))
  return match?.name ?? name
}

function adapterOf(options, proj) {
  if (options.adapter) return options.adapter
  const found = Object.keys(proj.installed)
  if (found.length === 1) return found[0]
  throw new Fail(found.length ? `several adapters are installed (${found.join(', ')}); pass --adapter` : 'no adapter is installed here; pass --adapter, or --root <project folder>')
}

/** A function or object that the package exports and no entry describes, such as `message` or `useToast`. */
function exportedWithoutEntry(proj, adapter, asked) {
  const p = proj.installed[adapter]
  const found = p?.dir && SUFFIX[adapter] && [...(exportsOf(p.dir, adapter) ?? [])].find((e) => e.toLowerCase() === asked.toLowerCase())
  return found && [`${found} (${adapter}): exported by ${p.name} ${p.version}, with no registry entry: not compared / unknown.`,
    `READ FIRST: ${join(p.dir, adapter === 'astro' ? 'src/index.ts' : 'dist/index.d.ts')} and the file it points to, before you use it.`].join('\n')
}

function unknownComponent(reg, name) {
  const bare = (text) => text.replaceAll('-', '')
  const near = reg.contracts().filter((c) => bare(c).includes(bare(name)) || bare(name).includes(bare(c))).sort((a, b) => bare(b).length - bare(a).length)
  return new Fail(`no component "${name}" in ${reg.version}${near.length ? `; close names: ${near.join(', ')}` : ''}. Search with \`list --grep\`.`)
}

function showAdapters(options, proj) {
  const lines = [`project: ${proj.root}`]
  const frameworks = FRAMEWORKS.filter((n) => proj.declared[n]).map((n) => `${n} ${proj.npmDir(n) ? json(join(proj.npmDir(n), 'package.json')).version : proj.declared[n]}`)
  for (const name of ['laravel/framework', 'livewire/livewire'])
    if (proj.composer.require?.[name]) frameworks.push(`${name} ${proj.locked(name) ?? proj.composer.require[name]}`)
  lines.push(`frameworks: ${frameworks.join(', ') || 'none found'}`)
  lines.push('installed:')
  for (const [adapter, p] of Object.entries(proj.installed))
    lines.push(`  ${adapter.padEnd(7)} ${p.name} ${p.version ?? '(number unknown: no composer.lock entry)'}${adapter === 'blade' && !p.views ? '  (vendor folder missing: run composer install)' : ''}`)
  if (!Object.keys(proj.installed).length) lines.push('  no iSPA Element adapter')
  for (const [name, range] of Object.entries(proj.declared))
    if (name.startsWith('@ispa-tech/element-') && !proj.npmDir(name)) lines.push(`declared but not installed: ${name} ${range}`)
  for (const name of ['core', 'css', 'tokens', 'alpine']) {
    const dir = proj.npmDir(`@ispa-tech/element-${name}`)
    if (dir) lines.push(`  support @ispa-tech/element-${name} ${json(join(dir, 'package.json')).version}`)
  }
  const reg = registry(options, proj)
  const version = [...new Set(Object.values(proj.installed).map((p) => p.version).filter(Boolean))].sort().at(-1)
  if (!reg.dir) {
    lines.push(`contracts: ${absent(version)}`, 'Without it, `show` and `types` read the installed adapter itself.')
    return lines.join('\n')
  }
  const commit = reg.manifest()?.source?.commit
  const known = components(reg).length
  lines.push(`contracts: ${reg.version} at ${relative(proj.root, reg.dir) || '.'}`)
  lines.push(`registry: ${known ? `${known} components${reg.catalog() ? ' (catalog.json)' : ' (index.json)'}` : 'none'}; contracts: ${reg.contracts().length} components${commit ? `; built from ${commit.slice(0, 8)}` : ''}`)
  lines.push(...versionWarnings(reg, proj))
  return lines.join('\n')
}

function setup(options, proj, reg) {
  const adapter = adapterOf(options, proj)
  const steps = reg.catalog()?.adapters?.[adapter]?.setup
  if (!steps) return `the registry of ${reg.version ?? 'this project'} has no setup steps; see references/setup.md`
  const dir = proj.installed[adapter]?.dir
  const meta = dir && existsSync(join(dir, 'package.json')) ? json(join(dir, 'package.json')).peerDependenciesMeta : null
  const optional = (name) => (meta?.[name]?.optional ? ' (optional)' : '')
  return [...versionWarnings(reg, proj, adapter), ...(steps.install ?? []), ...(steps.code ?? []), `peers: ${Object.entries(steps.peers ?? {}).map(([k, v]) => `${k}@${v}${optional(k)}`).join(', ') || 'none listed'}`, `source: ${[steps.source].flat().join(' ')}`].join('\n')
}

/** Without contracts, the files of the installed packages are the list. */
function installedComponents(proj) {
  const names = {}
  for (const [adapter, p] of Object.entries(proj.installed)) {
    const [folder, pattern] = { vue: ['dist', /^i-(.+)\.vue\.d\.ts$/], react: ['dist', /^i-(.+)\.d\.ts$/], svelte: ['dist', /^i-(.+)\.svelte\.d\.ts$/], astro: ['src', /^i-(.+)\.astro$/], blade: [null, /^(.+)\.blade\.php$/] }[adapter] ?? []
    const root = adapter === 'blade' ? p.views : p.dir && folder && join(p.dir, folder)
    if (root) names[adapter] = allFiles(root).map((f) => f.match(pattern)?.[1]).filter(Boolean).sort()
  }
  return names
}

const allFiles = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allFiles(join(dir, e.name)) : [e.name])) : [])

function list(options, proj, reg) {
  const adapter = options.adapter ?? (Object.keys(proj.installed).length === 1 ? Object.keys(proj.installed)[0] : null)
  const grep = options.grep?.toLowerCase()
  if (!reg.dir) {
    const names = installedComponents(proj)
    const lines = [absent(Object.values(proj.installed)[0]?.version), 'Files of the installed packages, without summaries:']
    for (const [a, list_] of Object.entries(names)) if (!adapter || a === adapter) lines.push(`${a}: ${list_.filter((n) => !grep || n.includes(grep)).join(' ')}`)
    return lines.join('\n')
  }
  const group = options.group?.toLowerCase()
  let listed = grep ? search(reg, grep) : components(reg)
  if (group) listed = listed.filter((c) => c.group?.toLowerCase().includes(group))
  const has = (c) => !adapter || (c.adapters[adapter] && !['missing', 'unavailable'].includes(c.adapters[adapter]))
  const lines = [...versionWarnings(reg, proj, adapter), `registry ${reg.version}${adapter ? `, adapter ${adapter}` : ''}:`]
  if (!grep && !group && reg.catalog()) {
    const groups = {}
    for (const c of listed.filter(has)) (groups[c.group] ??= []).push(c.name)
    for (const [name, names] of Object.entries(groups)) lines.push(`${name}: ${names.join(' ')}`)
    const without = listed.filter((c) => !has(c)).length
    if (without) lines.push(`${without} more components are not in ${adapter} (status missing).`)
    lines.push('For summaries: list --group <name> or list --grep <word>.')
    return lines.join('\n')
  }
  for (const c of listed) {
    const state = adapter ? (has(c) ? (c.adapters[adapter] === 'in' ? 'in' : c.adapters[adapter]) : 'missing') : Object.keys(c.adapters).filter((a) => !['missing', 'unavailable'].includes(c.adapters[a])).join(',')
    const summary = c.summary.length > 80 ? `${c.summary.slice(0, 77)}...` : c.summary
    lines.push(`${c.name} [${state}] ${summary}`)
  }
  if (!listed.length) lines.push('(nothing in the registry matches)')
  if (!reg.catalog()) {
    const known = new Set(components(reg).map((c) => c.name))
    const rest = reg.contracts().filter((name) => !known.has(name) && (!grep || name.includes(grep)))
    if (rest.length) lines.push(options.all || grep ? `contract only (no registry entry; see \`contract\`): ${rest.join(' ')}` : `${rest.length} more components have only a contract (--all or --grep shows them).`)
  }
  return lines.join('\n')
}

const needs = () => readJson(new URL('../data/needs.json', import.meta.url))

/** Whether an adapter has a component: true, false, or null when nothing here says so. The installed files win over contracts of another number. */
function availability(proj, reg, adapter) {
  const files = installedComponents(proj)[adapter]
  const listed = new Map(reg.dir && !reg.mismatch(adapter) ? components(reg).map((c) => [c.name, Boolean(c.adapters[adapter]) && !['missing', 'unavailable'].includes(c.adapters[adapter])]) : [])
  return (name) => listed.get(name) ?? (files?.length ? files.includes(name) : null)
}

function find(options, proj, reg) {
  const question = options._.slice(1).join(' ')
  if (!question.trim()) throw new Fail('find needs a need, such as find "confirm delete"')
  const adapter = adapterOf(options, proj)
  const data = needs()
  const inRegistry = new Map(reg.dir ? components(reg).map((c) => [c.name, c]) : [])
  const names = reg.dir ? [...new Set([...inRegistry.keys(), ...reg.contracts()])] : Object.keys(data.components)
  const words = (c) => [c?.aliases, c?.lookup_aliases, c?.keywords, c?.capabilities].flat(2).filter((x) => typeof x === 'string')
  const result = rank(question, vocabulary(data, names.map((name) => ({ name, summary: inRegistry.get(name)?.summary, extra: words(inRegistry.get(name)) }))))
  const has = availability(proj, reg, adapter)
  const known = new Set(names)
  const line = (f) => `  ${f.name}${f.summary ? `: ${f.summary}` : ''}${has(f.name) === null ? ` (whether ${adapter} has it is unknown here: \`types ${f.name}\`)` : ''}`
  const functionsFor = (name) => Object.entries(reg.lookup()?.names ?? {}).filter(([, hits]) => hits.some((h) => h.component === name && h.is === 'function' && h.in?.split(' ').includes(adapter))).map(([text]) => text)
  const absentLine = (f) => {
    const calls = functionsFor(f.name)
    if (calls.length) return `  ${f.name}: no component, but ${adapter} has ${calls.join(', ')} for scripts (\`show '${calls[0]}'\`)`
    const usable = (f.own.instead ?? []).filter((alt) => alt.components.every((c) => has(c)))
    return `  ${f.name}: ${usable.length ? `instead ${usable.map((alt) => (alt.components.length ? `${alt.components.join(' + ')} (${alt.how})` : alt.how)).join('; or ')}` : 'no substitute is known in the library'}`
  }
  const out = [...versionWarnings(reg, proj, adapter), `find "${question}" (${adapter}${reg.version ? `, ${reg.version}` : ', from the installed files'})`]
  const fits = result.fits.filter((f) => has(f.name) !== false).slice(0, 5)
  const lacking = result.fits.filter((f) => has(f.name) === false).slice(0, 5)
  const near = result.near.filter((f) => has(f.name) !== false).slice(0, 4)
  if (fits.length) out.push(fits.length > 1 ? 'several fit; choose by what each is for:' : 'fits:', ...fits.map(line))
  if (lacking.length) out.push(`NOT IN ${adapter}: do not write ${lacking.length > 1 ? 'these' : 'it'}`, ...lacking.map(absentLine))
  for (const need of result.none) {
    const own = need.components.filter((c) => known.has(c) && has(c) !== false)
    const not = need.components.filter((c) => !own.includes(c))
    out.push(`NO COMPONENT for "${need.by}" in any adapter. ${need.how}`, ...(own.length ? [`  build it from: ${own.join(', ')}${not.length ? ` (not in ${adapter}: ${not.join(', ')})` : ''}`] : []))
  }
  if (near.length) out.push(`${fits.length || lacking.length ? 'also near' : 'NOTHING FITS WELL; closest'}${result.unmatched.length ? ` (no component knows "${result.unmatched.join(' ')}")` : ''}, read before you use one:`, ...near.map(line))
  if (!fits.length && !lacking.length && !result.none.length && !near.length)
    out.push('NOTHING FITS: no component is known for this need. Try other words or `list`; otherwise use plain markup or a library of the project, and say so. Do not invent a component.')
  const printed = new Set([...fits, ...near, ...lacking].map((f) => f.name))
  const related = [...new Set(fits.slice(0, 2).flatMap((f) => f.own.related ?? []))].filter((name) => known.has(name) && has(name) !== false && !printed.has(name))
  if (related.length) out.push(`related: ${related.join(', ')}`)
  if (fits.length) out.push(`next: show ${fits.slice(0, 3).map((f) => f.name).join(' ')}`)
  // A need that is a situation, not a component: point to the pattern or guide.
  const situation = match(question).fits[0]
  if (situation) out.push(`pattern: ${situation.id} (\`pattern ${situation.id}\`)`)
  return out.join('\n')
}

function eventName(event, adapter, model) {
  if (adapter === 'vue') return `@${event.split(':').map(kebab).join(':')}`
  if (model === 'dom') return adapter === 'blade' ? `x-on:${event}` : `on("${event}")`
  return event
}

function propLine(prop, d, spell, long) {
  const own = d.signatures?.props?.[prop]
  const type = own?.type ? `: ${own.type}` : ''
  const dflt = own?.default === undefined ? '' : ` = ${own.default}`
  const doc = long && own?.doc ? `\n    ${own.doc}` : ''
  return `  ${spell(prop)}${own?.required ? ' (required)' : ''}${type}${dflt}${own?.deprecated ? ` DEPRECATED: ${own.deprecated}` : ''}${doc}`
}

/** The signatures of the groups that are printed, as the places where a type can be named. */
const signatureTexts = (sig, want) => [
  ...['props', 'events', 'slots'].filter(want).flatMap((group) => Object.values(sig[group] ?? {}).map((x) => x?.type)),
  ...(want('methods') ? Object.values(sig.exposed ?? {}) : []),
  ...(want('functions') ? Object.values(sig.functions ?? {}).map((x) => x.type) : []),
]

const typeCommand = (name, options) => `\`type <Name> ${name}${options.adapter ? ` --adapter ${options.adapter}` : ''}\``

/** No type is left out without a word: each one that a signature names and that is not printed is named here, with the reason. */
function omittedTypes(d, texts, printed, name, options) {
  const types = d.signatures?.types ?? {}
  const left = namedIn(types, [...texts, ...printed.map((key) => types[key])]).filter((key) => !printed.includes(key))
  if (options.compact) return left.length ? [`types not printed: ${left.map(baseName).join(', ')} (\`type <Name>\`)`] : []
  const how = `print one with ${typeCommand(name, options)}`
  const long = left.filter((key) => types[key].length > SHORT)
  const other = left.filter((key) => !long.includes(key))
  return [...(long.length ? [`types not printed (over ${SHORT} characters; ${how}): ${long.map((key) => sized(types, key)).join(', ')}`] : []),
    ...(other.length ? [`types not printed (not used by a prop itself${long.length ? '' : `; ${how}`}): ${other.map(baseName).join(', ')}`] : [])]
}

/** Types that a registry entry names and does not hold, with the package that the installed declarations import them from. */
function outsideLine(proj, adapter, types, keys, texts) {
  const names = outside(types, keys, texts).map((name) => { const from = proj.installed[adapter]?.dir && origin(proj, adapter, name); return from ? `${name} (from ${from})` : name })
  return names.length ? [`not in the registry: ${names.join(', ')}`] : []
}

function unreadLine(name, list, short) {
  const what = list.map((entry) => {
    if (entry === 'props.type') return 'the types of the props'
    if (entry === 'exposed') return 'what the component exposes'
    if (!entry.includes('.')) return `the ${entry}`
    const [kind, ...rest] = entry.split('.')
    return `${{ events: 'payload of event', slots: 'what is passed to slot', props: 'type of prop', types: 'type' }[kind] ?? kind} ${rest.join('.')}`.trim()
  })
  return `UNKNOWN (${short ? '' : 'the registry could not read it; do not guess, '}read \`types ${name}\`): ${what.join('; ')}`
}

function exampleLines(options, d, reg) {
  const state = stateOf(d, 'example')
  const note = state && state !== 'verified' ? ` [${state}: build it before you rely on it]` : ''
  const code = (kind, file) => (options.example ? [`${kind}${file ? `, ${file} in the repository, not in the package` : ''}:${note}`, d.example.code] : [`more: --example (${kind})${note}`])
  const kinds = d.examples
  if (!kinds) { // registry 2026.12.21
    if (d.example?.code) return code('tested example', d.example.file)
    return [d.gate_examples?.length ? `example only in the library's repository (opened by its browser check, not in the package): ${d.gate_examples.join(' ')}` : 'example: none']
  }
  if (kinds.missing) return ['example: missing (none in the registry)']
  const tested = kinds.tested && d.example?.code
  const docs = kinds.documentation ?? []
  const pages = kinds.gate?.files ?? []
  if (!options.example) {
    const have = [tested && 'tested example', docs.length && `${docs.length} documentation snippets, not run by a test`, pages.length && `${pages.length} pages in the repository only, not in the package`]
    return [`more: --example (${have.filter(Boolean).join('; ')})${note}`]
  }
  const out = tested ? code('tested example', kinds.tested.file) : []
  if (pages.length) {
    const url = kinds.gate.url.replace('<commit>', reg.manifest()?.source?.commit ?? '<commit>')
    out.push(`browser-gate pages (repository only, NOT files of the installed package), under ${url} : ${pages.join(' ')}`)
  }
  for (const x of docs) {
    out.push(`documentation snippet (no test runs it; may be incomplete): ${x.path} of ${x.package}`)
    if (!tested) out.push(x.code)
  }
  return out
}

const GROUPS = ['import', 'props', 'events', 'slots', 'methods', 'functions', 'models', 'types', 'examples']

/** One group of the adapter's own API, with what its state asks of the reader. */
function section(d, group, items, lines, ctx, separator = ' ') {
  const state = stateOf(d, group)
  const label = group === 'models' ? 'two-way' : group
  // Compact: the groups with nothing to print share one line per reason.
  if (ctx.empty && !items.length && state !== 'unsupported') {
    const reason = state === 'not_applicable' ? 'not applicable' : SOUND.includes(state) ? 'none' : 'not compared / unknown'
    ;(ctx.empty[reason] ??= []).push(`${label}${reason === 'none' ? ` (${state})` : ''}`)
    if (state === 'partial' || state === 'unknown') ctx.read.push(`${label} ${state}`)
    if (state === 'extracted') ctx.extracted = true
    return []
  }
  if (state === 'unsupported') return [`${label}: UNSUPPORTED on ${ctx.adapter}: do not use it; tell the user.`]
  if (state === 'not_applicable') return [`${label}: not applicable (${ctx.adapter} has no such concept)`]
  const read = state === 'partial' || state === 'unknown'
  if (read) ctx.read.push(`${label} ${state}`)
  if (state === 'extracted') ctx.extracted = true
  if (!items.length) return [`${label}: ${SOUND.includes(state) ? `none (${state})` : 'not compared / unknown (not listed is not the same as none)'}`]
  const note = state === 'extracted' || read ? ` (${state})` : ''
  return [lines ? `${label}${note}:` : `${label}${note}: ${items.join(separator)}`, ...(lines ? items : [])]
}

/** The contract describes the Vue-style API. It is printed only on request and always says where it comes from. */
function contractBlock(options, d, adapter) {
  const c = d.contract
  if (!c) return ['contract: none for this component']
  const head = `CONTRACT ${c.published ?? c.file ?? ''} (Vue-style API shared by all adapters; NOT the declarations of ${adapter}):`
  if (options.section) return [head, c[options.section] === undefined ? `  no section "${options.section}"; sections: ${Object.keys(c).join(' ')}` : JSON.stringify(c[options.section])]
  const out = [head]
  if (c.summary) out.push(`  ${c.summary}`)
  const values = Object.entries(c.props ?? {}).filter(([, v]) => v.values).map(([k, v]) => `  ${k}: ${v.values.join(' | ')}`)
  if (options.contract) out.push(...values, ...(c.keyboard ?? []).map((k) => `  key ${k.keys.join('/')}: ${k.action}`),
    ...(d.deprecated ?? []).map((x) => `  deprecated: ${x.prop}${x.value === undefined ? '' : `=${x.value}`} -> ${x.replacement}`))
  if (options.notes) {
    const notes = [...(c.adapter_notes ?? []).map((n) => `  note: ${n}`), ...Object.entries(d.signatures?.events ?? {}).filter(([, v]) => v.doc).map(([e, v]) => `event ${e}: ${v.doc}`)]
    out.push(...(notes.length ? notes : ['  no behavior notes for this component']))
  }
  return out
}

/** What the installed package itself says, when the registry cannot be used for it. */
function fromPackage(options, proj, reg, name, adapter, why) {
  try {
    return [why, types(options, proj, reg)].join('\n')
  } catch (error) {
    if (!(error instanceof Fail)) throw error
    return [why, error.message].join('\n')
  }
}

/** One or more components. What holds for all of them (a version warning, what "extracted" means) is said once. */
function show(options, proj, reg) {
  const asked = options._.slice(1)
  if (!asked.length) throw new Fail('show needs a component name')
  const shared = { warned: false, extracted: false }
  if (asked.length === 1) return showOne(options, asked[0], proj, reg, shared).concat(shared.extracted ? [EXTRACTED] : []).join('\n')
  let code = 0
  const blocks = asked.map((name) => {
    try { return showOne(options, name, proj, reg, shared).join('\n') } catch (error) {
      if (!(error instanceof Fail)) throw error
      code = 2
      return error.message
    }
  })
  return { text: [...blocks, ...(shared.extracted ? [EXTRACTED] : [])].join('\n\n'), code }
}

const EXTRACTED = 'extracted = read from the source, not confirmed another way: build or type-check.'

function showOne(options, asked, proj, reg, shared) {
  const adapter = adapterOf(options, proj)
  const name = resolveName(reg, asked, adapter)
  options = { ...options, _: ['types', name] }
  if (!reg.dir) return [fromPackage(options, proj, reg, name, adapter, `${shared.warned ? '' : `${absent(proj.installed[adapter]?.version)}\n`}${(shared.warned = true) && ''}Fallback: the declarations of the installed package.`)]
  const warnings = shared.warned ? [] : versionWarnings(reg, proj, adapter)
  shared.warned = true
  // Another version's registry is never shown as if it were this one's.
  if (reg.mismatch(adapter) && adapter !== 'html') return [...warnings, fromPackage(options, proj, reg, name, adapter, `Shown instead: the declarations of the installed ${adapter} package.`)]
  const d = reg.detail(name, adapter)
  if (!d) {
    const exported = exportedWithoutEntry(proj, adapter, asked)
    if (exported && !reg.contracts().includes(name)) return [...warnings, exported]
    if (!reg.contracts().includes(name)) throw unknownComponent(reg, name)
    return [...warnings,
      `${name}: no registry entry for ${adapter} in ${reg.version}. The registry does not say whether ${adapter} has it: unknown.`,
      `contract (Vue API): element-lookup contract ${name}`,
      `what ${adapter} really accepts: element-lookup types ${name} --adapter ${adapter}`]
  }
  for (const hit of componentName(asked) === name ? [] : lookupHits(reg, asked))
    if (hit.component === name && hit.is !== 'export') warnings.push(`${asked}: ${hit.in ? `${hit.is} of ${name} in ${hit.in}` : `${hit.is}: here it is ${name}`}${hit.in && !hit.in.split(' ').includes(adapter) ? ` (not listed for ${adapter})` : ''}`)
  if (options.field) return [d[options.field] === undefined ? `no field "${options.field}"` : JSON.stringify(d[options.field], null, 1)]
  const out = [...warnings, `${name} (${adapter}) ${d.status}, ${reg.version}`]
  const api = d.api ?? {}
  const inPlugin = /the Alpine plugin has ([^)]+)/.exec(d.reason ?? api.reason ?? '')
  if (inPlugin) return [...out, `NO TAG: ${adapter} has no ${name} component; the Alpine plugin has ${inPlugin[1]}. Use that, not a tag. How it is called: README.md and docs of the package, and \`contract ${name}\`.`]
  if (d.status === 'missing' || api.available === false || !d.api)
    return [...out, `MISSING: ${adapter} does not have ${name} (${d.reason ?? api.reason ?? 'no export'}). Do not write it; \`find "${name}"\` names what may do the job; else plain markup, and say so.`]
  const only = options.only?.split(',').map((g) => g.trim())
  const unknownGroup = only?.find((g) => !GROUPS.includes(g))
  if (unknownGroup) throw new Fail(`unknown group "${unknownGroup}"; use ${GROUPS.join(', ')}`)
  // A part that is asked for by its own option is printed alone: the API was, or can be, printed by a plain `show`.
  const parts = [...(options.contract || options.section || options.notes ? contractBlock(options, d, adapter) : []), ...(options.example && !only?.includes('examples') ? exampleLines(options, d, reg) : [])]
  if (parts.length && !only && !options.compact) return [...out, ...parts]
  const want = (group) => !only || only.includes(group)
  const spell = adapter === 'blade' || adapter === 'html' ? kebab : (x) => x
  const short = options.compact
  const props = api.props ?? []
  const sig = d.signatures ?? {}
  const events = api.events ?? []
  const slots = api.slots ?? []
  const ctx = { proj, adapter, name, read: [], extracted: false, empty: short ? {} : null }
  if (api.unverified || d.status === 'unverified') out.push(short ? 'UNVERIFIED: names come from markup or the source; another name may exist. Check the installed package.'
    : 'UNVERIFIED: names come from demo markup or the source, not from types; a name that is not listed may still exist. Check the installed package.')
  if (options.prop) return [...out, ...propAnswer(options, d, { proj, adapter, name, props, events, slots, spell })]
  if (want('import')) {
    const state = stateOf(d, 'import')
    // `<ITable>` and its package are in the import line of most adapters.
    if (d.use && !(d.import && /^<\w+>$/.test(d.use) && d.import.includes(`{ ${d.use.slice(1, -1)} }`))) out.push(`use: ${d.use}   package: ${d.package}`)
    if (d.import) out.push(d.import.startsWith('import ') ? d.import : `import: ${d.import}`)
    if (d.styles) out.push(`styles: ${[d.styles].flat().join(' ')}`)
    if (!d.import && !d.use) out.push(...section(d, 'import', [], false, ctx))
    else if (state === 'unsupported') out.push('import and setup are UNSUPPORTED: do not use; tell the user')
    else if (state === 'extracted') ctx.extracted = true
    else if (state === 'partial' || state === 'unknown') ctx.read.push(`import ${state}`)
    for (const x of d.dependencies ?? []) out.push(`needs: ${short && x.needs.length > SHORT ? `${x.needs.slice(0, SHORT)}... (${x.needs.length} characters: --only import)` : x.needs}`)
  }
  const printed = []
  if (want('props')) {
    const items = short ? props.map((p) => `${spell(p)}${sig.props?.[p]?.required ? '*' : ''}${[undefined, 'undefined'].includes(sig.props?.[p]?.default) ? '' : `=${sig.props[p].default}`}${sig.props?.[p]?.deprecated ? ' (DEPRECATED)' : ''}`)
      : props.map((p) => propLine(p, d, spell))
    out.push(...section(d, 'props', items, !short, ctx))
    if (!short) {
      printed.push(...namedIn(sig.types ?? {}, props.map((p) => sig.props?.[p]?.type)).filter((key) => sig.types[key].length <= SHORT))
      out.push(...printed.map((key) => typeLine(key, sig.types[key])))
    }
    if (props.length && !d.signatures) out.push(`  (no types in this registry: \`types ${name}\` is exact)`)
    if (!short && api.inherited?.length) out.push(`native attributes of the root: ${api.inherited.map(spell).join(' ')}`)
  }
  if (want('events')) out.push(...section(d, 'events', events.map((e) => `${eventName(e, adapter, api.event_model)}${!short && sig.events?.[e]?.type ? `: ${sig.events[e].type}` : ''}`), false, ctx, short ? ' ' : '; '))
  if (want('slots')) out.push(...section(d, 'slots', slots.map((x) => `${x}${!short && sig.slots?.[x]?.type ? `: ${sig.slots[x].type}` : ''}`), false, ctx, short ? ' ' : '; '))
  const methods = Object.keys(sig.exposed ?? {}).map((m) => (only?.includes('methods') ? `${m}: ${sig.exposed[m]}` : m))
  const models = (sig.models ?? []).map((m) => Object.values(m).join('/'))
  const empty = []
  for (const [group, items] of [['methods', methods], ['models', models]]) {
    if (!want(group)) continue
    if (items.length || stateOf(d, group) || only || short) out.push(...section(d, group, items, false, ctx, short ? ' ' : '; '))
    else empty.push(group)
  }
  if (empty.length) out.push(`not compared / unknown: ${empty.join(', ')}`)
  for (const [reason, groups] of Object.entries(ctx.empty ?? {})) out.push(`${reason}: ${groups.join(', ')}`)
  if (want('functions')) out.push(...functionLines(d, only?.includes('functions'), short))
  if (only?.includes('types')) {
    const keys = Object.keys(sig.types ?? {})
    if (!d.signatures) out.push(`types: unknown (no types in this registry: \`types ${name}\` is exact)`)
    else out.push(keys.length ? 'types:' : 'types: none named in the registry', ...printTypes(sig.types ?? {}, keys, { all: options.all, how: typeCommand(name, options) }), ...outsideLine(proj, adapter, sig.types ?? {}, keys, []))
  } else out.push(...omittedTypes(d, signatureTexts(sig, want), printed, name, options))
  if (want('events')) {
    if (api.unknown?.events?.length) out.push(`NOT ESTABLISHED for ${adapter} (${short ? '' : 'contract events neither found nor proven missing; '}test before you use one): ${api.unknown.events.join(' ')}`)
    if (api.native_handlers?.length) out.push(`native handlers ${short ? '(NOT component events)' : "the framework declares (NOT component events; may not fire for the component's purpose)"}: ${api.native_handlers.join(' ')}`)
  }
  if (!only) {
    if (api.bindable?.length) out.push(`bindable: ${api.bindable.join(' ')}`)
    for (const [from, to] of Object.entries(sig.renamed ?? {})) out.push(`written as: ${from} -> ${to}`)
    const missing = Object.entries(api.missing ?? {}).filter(([, v]) => v.length).map(([k, v]) => `${k} ${v.map(k === 'props' ? spell : String).join(' ')}`)
    if (missing.length) out.push(`NO ${adapter} NAME (${short ? 'never write these; another name may do the job' : `never write these; the job may have another name here, see \`types ${name}\``}): ${missing.join('; ')}`)
    if (sig.not_read?.length) out.push(unreadLine(name, sig.not_read, short))
    if (d.aliases?.length && !short) out.push(`value aliases: ${d.aliases.map((a) => `${a.prop}=${a.value}->${a.same_as}`).join(' ')}`)
    if (Object.keys(d.unsupported_values ?? {}).length) out.push(`values not drawn: ${JSON.stringify(d.unsupported_values)}`)
    if (api.notes?.length && !short) out.push(...api.notes.map((n) => `note: ${n}`))
  }
  out.push(...parts)
  if (short && !only) out.push(leftOut(d, name, props))
  else {
    if (want('examples')) out.push(...exampleLines(options, d, reg))
    if (!only) {
      if (d.mapping?.length) out.push(`names in other adapters: map ${name} --to <adapter>`)
      const more = contractParts(d, props)
      const notes = d.contract?.adapter_notes?.length ?? 0
      if (more.length || notes) out.push(`contract (Vue-style, separate): ${[more.length && `--contract (${more.join(', ')})`, notes && `--notes (${notes} behavior notes: read them for events, async work, validation)`].filter(Boolean).join('; ')}`)
    }
  }
  if (ctx.extracted) shared.extracted = true
  if (ctx.read.length) out.push(`READ FIRST (${ctx.read.join(', ')}): ${shownPath(proj.root, declarations(proj, adapter, name))} before you use any of these.`)
  const extra = Object.keys(d).filter((k) => !KNOWN_FIELDS.has(k))
  if (extra.length && !only) out.push(`more: --field ${extra.join('|')}`)
  return out
}

/** What `--contract` would add for this adapter. */
function contractParts(d, props) {
  const limited = Object.entries(d.contract?.props ?? {}).filter(([p, v]) => v.values && props.includes(p)).map(([p]) => p)
  return [limited.length && `allowed values of ${limited.join(', ')}`, d.contract?.keyboard?.length && 'keys', d.deprecated?.length && 'deprecations'].filter(Boolean)
}

/** The one line that says what `--compact` did not print, with the option that prints it. */
function leftOut(d, name, props) {
  const sig = d.signatures ?? {}
  const typed = ['props', 'events', 'slots'].filter((g) => Object.values(sig[g] ?? {}).some((x) => x?.type))
  const more = contractParts(d, props)
  const notes = d.contract?.adapter_notes?.length ?? 0
  const kinds = d.examples
  const example = kinds ? !kinds.missing : Boolean(d.example?.code)
  const parts = [
    typed.length && `types of the ${typed.join(', ')}${d.aliases?.length ? ', value aliases' : ''}${d.api.inherited?.length ? ', native attributes' : ''}${d.api.notes?.length ? ', remarks' : ''} (plain show)`,
    more.length && `${more.join(', ')} (--contract, Vue-style)`,
    notes && `${notes} behavior notes (--notes)`,
    example && `example${kinds?.tested ? '' : ', none tested'} (--example)`,
    d.mapping?.length && `other adapters (map ${name} --to <adapter>)`,
  ].filter(Boolean)
  return parts.length ? `left out by --compact: ${parts.join('; ')}` : 'left out by --compact: nothing'
}

function functionLines(d, full, short) {
  const clip = (text, max) => (full || text.length <= max ? text : `${text.slice(0, max)}...`)
  const functions = Object.entries(d.signatures?.functions ?? {})
  const plain = (d.exports ?? []).filter((e) => e.kind !== 'component' && e.kind !== 'type' && !d.signatures?.functions?.[e.name])
  if (!functions.length && !plain.length) return []
  if (short && !full) return [`functions and objects for scripts (--only functions): ${[...functions.map(([n]) => n), ...plain.map((e) => e.name)].join(', ')}`]
  return [`functions and objects for scripts${full ? '' : ' (full text: --only functions)'}:`,
    ...functions.map(([n, v]) => `  ${n}: ${clip(v.type, 160)}${v.doc ? `\n    ${clip(v.doc.split(/(?<=\.) /)[0], 160)}` : ''}`),
    ...plain.map((e) => `  ${e.name} (${e.kind}; no signature in the registry)`)]
}

/** One prop with every type it refers to; an event, slot or method of that name is answered as what it is. */
function propAnswer(options, d, { proj, adapter, name, props, events, slots, spell }) {
  const sig = d.signatures ?? {}
  const types = sig.types ?? {}
  const withTypes = (text) => {
    const keys = closure(types, namedIn(types, [text]))
    return [...printTypes(types, keys, { all: options.all, how: typeCommand(name, options) }), ...outsideLine(proj, adapter, types, keys, [text])]
  }
  const prop = props.find((p) => p === camel(options.prop))
  if (!prop) {
    const wanted = camel(options.prop.replace(/^@/, ''))
    for (const [kind, names, texts] of [['an event', events, sig.events], ['a slot', slots, sig.slots], ['a method', Object.keys(sig.exposed ?? {}), sig.exposed]]) {
      if (!names.includes(wanted)) continue
      const text = kind === 'a method' ? texts[wanted] : texts?.[wanted]?.type
      return [`${options.prop} is ${kind}, not a prop: ${kind === 'an event' ? eventName(wanted, adapter, d.api.event_model) : wanted}${text ? `: ${text}` : ''}`, ...withTypes(text)]
    }
    return [`${options.prop}: not listed for ${adapter}: unknown. Read ${shownPath(proj.root, declarations(proj, adapter, name))}`]
  }
  const out = [propLine(prop, d, spell, true), ...withTypes(sig.props?.[prop]?.type)]
  if (!d.signatures) out.push(`  (no types in this registry: \`types ${name}\` is exact)`)
  const state = stateOf(d, 'props')
  if (state && state !== 'verified') out.push(`props state: ${state}; confirm in ${shownPath(proj.root, declarations(proj, adapter, name))}`)
  if (d.contract?.props?.[prop]?.values) out.push('allowed values are in the contract: add --contract')
  return out
}

/** Answers from `mapping` only. A name that has no row, or a row that says unknown, is answered as unknown. */
function map(options, proj, reg) {
  const [, asked, term] = options._
  if (!asked) throw new Fail('map needs a component name')
  if (!reg.dir) throw new Fail(absent(Object.values(proj.installed)[0]?.version))
  const from = options.from ?? adapterOf(options, proj)
  const name = resolveName(reg, asked, from)
  if (!options.to) throw new Fail('map needs --to <adapter>')
  const [a, b] = [from, options.to].map((adapter) => reg.detail(name, adapter))
  const head = `${name}: ${from} -> ${options.to} (${reg.version})`
  const warnings = [from, options.to].flatMap((adapter) => versionWarnings(reg, proj, adapter))
  if (!a?.mapping || !b?.mapping) return [...warnings, head, `unknown: the registry has no mapping of ${name} for ${!a?.mapping ? from : options.to}. Read \`show ${name} --adapter ${options.to}\`; do not guess from a similar name.`].join('\n')
  const say = (row) => {
    const names = [row?.name ?? []].flat()
    if (!row || row.status === 'unknown') return 'unknown (not shown either way)'
    if (row.status === 'unsupported') return `unsupported: ${options.to} does not have it; tell the user`
    return `${names.join(', ') || '(no name)'}${row.name_kind ? ` (${row.name_kind})` : ''}, ${row.status} against the contract`
  }
  const line = (row) => {
    const other = b.mapping.find((r) => r.concept === row.concept)
    return [`${[row.name ?? row.contract ?? '-'].flat().join(', ')} [${row.concept}] -> ${say(other)}`, ...(other?.note ? [`  ${options.to}: ${other.note}`] : []), ...(term && row.note ? [`  ${from}: ${row.note}`] : [])].join('\n')
  }
  if (!term) return [...warnings, head, ...a.mapping.map(line)].join('\n')
  // The contract's names are Vue names, so only a Vue question may use them.
  const rows = a.mapping.filter((r) => [r.name ?? []].flat().some((n) => camel(n) === camel(term)) || (from === 'vue' && r.contract === camel(term)))
  if (!rows.length) return [...warnings, head, `unknown: the mapping of ${from} has no row for "${term}". Do not guess from a similar name; read \`show ${name} --adapter ${options.to}\`.`].join('\n')
  return [...warnings, head, ...rows.map(line)].join('\n')
}

const usesType = (d, key) => Object.entries(d?.signatures?.props ?? {}).find(([, p]) => namedIn({ [key]: '' }, [p.type]).length)?.[0]

/** One named type of the adapter. The registry answers for the installed number only; else the declarations of the package do. */
function type(options, proj, reg) {
  const [, asked, component] = options._
  if (!asked) throw new Fail('type needs the name of a type')
  const adapter = adapterOf(options, proj)
  const name = baseName(asked)
  const mismatch = reg.mismatch(adapter)
  const warnings = versionWarnings(reg, proj, adapter)
  const folder = reg.dir && join(reg.dir, 'registry', adapter)
  const owners = component ? [resolveName(reg, component, adapter)]
    : folder && existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort() : []
  const entries = mismatch ? [] : owners.map((owner) => ({ owner, types: reg.detail(owner, adapter)?.signatures?.types ?? {} }))
  const meanings = new Map()
  const near = new Set()
  for (const { owner, types } of entries) for (const key of Object.keys(types)) {
    if (baseName(key) !== name) { if (baseName(key).toLowerCase().includes(name.toLowerCase())) near.add(baseName(key)); continue }
    const same = meanings.get(`${key} ${types[key]}`)
    if (same) same.owners.push(owner)
    else meanings.set(`${key} ${types[key]}`, { key, types, owners: [owner] })
  }
  if (!meanings.size) {
    const found = declared(proj, adapter, name)
    const reason = mismatch ? 'the contracts are another version' : !reg.dir ? 'the contracts are not installed' : entries.some((e) => Object.keys(e.types).length) || component ? 'the registry does not hold it' : `the registry of ${reg.version} has no types`
    const from = !found && origin(proj, adapter, name)
    if (from) throw new Fail([...warnings, `${name}: a type of ${from}, not of the library; read its declarations`].join('\n'))
    if (!found) throw new Fail([...warnings, `${name}: unknown (${reason}, and no installed ${adapter} package declares it)${near.size ? `. Close names: ${[...near].join(', ')}` : ''}`].join('\n'))
    const own = { [name]: found.text }
    return [...warnings, `${name} (${adapter}): ${reason}; from the installed declarations:`, shownPath(proj.root, found.file), found.text, ...outsideLine(proj, adapter, own, [name], []), importLine(proj, adapter, name)].join('\n')
  }
  const all = [...meanings.values()]
  const out = [...warnings, all.length === 1 ? `${name} (${adapter}), ${reg.version}, used by ${all[0].owners.join(', ')}` : `${name} has ${all.length} meanings in ${adapter}, ${reg.version}; add the component to choose one`]
  for (const { key, types, owners: of } of all) {
    const keys = closure(types, [key])
    if (all.length > 1) out.push(`of ${of.join(', ')}:`)
    out.push(...printTypes(types, keys, { all: options.all, how: typeCommand(of[0], options) }), ...outsideLine(proj, adapter, types, keys, []))
  }
  // Vue: a type that is not exported can still be named through the prop that has it.
  const owner = adapter === 'vue' && all[0].owners.find((o) => usesType(reg.detail(o, adapter), all[0].key))
  return [...out, importLine(proj, adapter, name, owner && { component: pascal(`i-${owner}`), prop: usesType(reg.detail(owner, adapter), all[0].key) }, reg.detail(all[0].owners[0], adapter)?.signatures?.importable?.[all[0].key])].join('\n')
}

function walk(dir, fileName) {
  for (const entry of existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []) {
    if (entry.isDirectory()) { const found = walk(join(dir, entry.name), fileName); if (found) return found }
    else if (entry.name === fileName) return join(dir, entry.name)
  }
  return null
}

/** The props of a Blade view: the only check that exists for a Blade tag, since PHP has no types for it. */
function bladeProps(file) {
  const text = textOf(file)
  const block = text.match(/@props\(\[([\s\S]*?)\n?\]\)/)?.[1]
  if (block === undefined) return null
  const names = [...block.matchAll(/(?:^|[,\[\n])\s*'([A-Za-z][\w-]*)'\s*(?==>|,|$)/g)].map((m) => m[1])
  const aware = text.match(/@aware\(\[([\s\S]*?)\]\)/)?.[1] ?? ''
  for (const m of aware.matchAll(/'([A-Za-z][\w-]*)'\s*=>/g)) names.push(m[1])
  return { names: [...new Set(names)], block, comment: text.match(/\{\{--([\s\S]*?)--\}\}/)?.[1].trim() }
}

/** Vue writes every prop twice, each as an object of several lines, and lists internal ones too. One line for a public prop says the same. */
function shortenVue(lines) {
  const second = lines.findIndex((l) => l.includes("PublicProps, Readonly<import('vue').ExtractPropTypes<{"))
  const text = (second < 0 ? lines : lines.slice(0, second)).filter((l) => !/^\s*(required|default):/.test(l)).join('\n')
    .replace(/\{\n\s*type: ([^\n]*);\n\s*\};/g, '$1;')
    .replace(/^( *)\/\*\*(?:(?!\*\/)[\s\S])*?@internal[\s\S]*?\*\/\n\1[\w'-]+\??: (?:[^\n]*;\n|[^\n]*\{\n[\s\S]*?\n\1\}[^\n]*;\n)/gm, '')
  return text.split('\n')
}

function types(options, proj, reg) {
  const name = resolveName(reg, options._[1] ?? '')
  if (!name) throw new Fail('types needs a component name')
  const adapter = adapterOf(options, proj)
  const installed = proj.installed[adapter]
  if (adapter === 'html') return `html has no types. Use \`show ${name} --adapter html --example\` and the README of @ispa-tech/element-html (tags, attributes and events).`
  if (!installed?.dir) throw new Fail(`${adapter} is not installed in ${proj.root}`)
  if (adapter === 'blade') {
    const file = installed.views && join(installed.views, `${name}.blade.php`)
    if (!file || !existsSync(file)) throw new Fail(`no Blade view "${name}" in ${installed.views}. Blade does not have this component under that name.`)
    const view = bladeProps(file)
    return [shownPath(proj.root, file), view?.comment ?? '', `@props([${view?.block ?? ''}\n])`, 'Write props in kebab case on the tag. Other attributes go to the root element as they are.'].join('\n')
  }
  const base = `i-${name}`
  const [folder, suffix] = SUFFIX[adapter]
  const file = walk(join(installed.dir, folder), `${base}${suffix}`)
  if (!file) throw new Fail(`${installed.name} ${installed.version} has no component file ${base}${suffix}: this adapter does not have "${name}" under that name.`)
  let text = textOf(file)
  if (adapter === 'astro') text = text.match(/^---\n([\s\S]*?)\nconst /m)?.[1] ?? text.split('\n---')[0]
  let lines = text.split('\n').filter((l) => !/^\s*(import |\/\/# sourceMapping)/.test(l))
  if (adapter === 'vue') lines = shortenVue(lines)
  const max = options.all ? Infinity : 140
  return [shownPath(proj.root, file), ...lines.slice(0, max), lines.length > max ? `... ${lines.length - max} more lines (--all)` : ''].filter(Boolean).join('\n')
}

function contract(options, proj, reg) {
  if (!reg.dir) throw new Fail(absent(Object.values(proj.installed)[0]?.version))
  const name = resolveName(reg, options._[1] ?? '')
  const file = join(reg.dir, 'components', `${name}.md`)
  if (!name || !existsSync(file)) throw unknownComponent(reg, name)
  const [, front = '', body = ''] = textOf(file).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  const adapter = options.adapter ?? (Object.keys(proj.installed).length === 1 ? Object.keys(proj.installed)[0] : null)
  const label = `CONTRACT ${shownPath(proj.root, file)} (Vue-style API shared by all adapters${adapter === 'vue' ? '' : `; NOT the declarations of ${adapter ?? 'React, Svelte, Astro, HTML or Blade'}: their names differ, use \`show ${name}\``})`
  if (options.body) return `${label}\n${body.trim()}`
  // Without the blocks that describe the look and the quality gate.
  const kept = []
  let skip = false
  for (const line of front.split('\n')) {
    if (/^\S/.test(line)) skip = /^(motion|footprint|strings|gate|anatomy):/.test(line)
    if (!skip) kept.push(line)
  }
  return [...versionWarnings(reg, proj), label, ...kept, `prose: --body (${body.length} characters)`].join('\n')
}

/** The API of a contract's front matter. Only the three lists that `check` needs. */
function contractApi(reg, name) {
  if (!reg.dir) return null
  const file = join(reg.dir, 'components', `${name}.md`)
  if (!existsSync(file)) return null
  const front = textOf(file).split('\n---\n')[0]
  const props = {}
  const block = front.match(/\n  props:\n((?: {4}.*\n?)+)/)?.[1] ?? ''
  for (const m of block.matchAll(/^ {4}(\w+): (.*)$/gm)) props[m[1]] = { values: m[2].match(/values: \[([^\]]*)\]/)?.[1].split(',').map((v) => v.trim().replace(/^'|'$/g, '')), deprecated_alias: m[2].match(/deprecated_alias: (\w+)/)?.[1] }
  const listOf = (key) => front.match(new RegExp(`\\n  ${key}: \\[([^\\]]*)\\]`))?.[1].split(',').map((v) => v.trim().replace(/^'|'$/g, '')).filter(Boolean) ?? []
  return { props, events: listOf('events'), slots: listOf('slots') }
}

/**
 * What `check` can rely on for one component on one adapter. `weak` means that the evidence is from another version or incomplete: nothing it says
 * is an error then. Null when there is no evidence at all.
 */
function knowledge(reg, proj, name, adapter) {
  const mismatch = reg.mismatch(adapter)
  const d = reg.dir ? reg.detail(name, adapter) : null
  const contract = () => contractApi(reg, name)
  const views = proj.installed.blade?.views
  const fromView = () => {
    const file = adapter === 'blade' && views && join(views, `${name.replaceAll('.', '/')}.blade.php`)
    const view = file && existsSync(file) ? bladeProps(file) : null
    return view && { sure: {}, shaky: false, props: view.names, events: null, slots: null, inherited: [], missing: {}, values: contract()?.props ?? {}, aliases: [], unsupported: {}, renamed: {} }
  }
  // The view in vendor is the installed package itself, so it wins over contracts of another number.
  if (mismatch && fromView()) return fromView()
  if (d?.status === 'missing' || d?.api?.available === false) return mismatch ? { unreadable: `the contracts are another version, so whether ${adapter} has it is unknown` } : { unavailable: d.reason ?? d.api.reason ?? 'no export' }
  if (d?.api) {
    if (d.api.unverified || d.status === 'unverified') return { unreadable: 'the registry marks this API unverified' }
    return { props: d.api.props ?? [], events: d.api.events ?? [], slots: d.api.slots ?? [], inherited: d.api.inherited ?? [], missing: d.api.missing ?? {},
      values: d.contract?.props ?? {}, aliases: d.aliases ?? [], unsupported: d.unsupported_values ?? {}, renamed: d.signatures?.renamed ?? {}, weak: mismatch,
      signatures: d.signatures, deprecated: d.deprecated ?? [], mapping: d.mapping ?? [], entry: d, propsVerified: stateOf(d, 'props') === 'verified', sure: Object.fromEntries(['props', 'events', 'slots'].map((g) => [g, trusted(d, g)])), shaky: ['partial', 'unknown'].includes(stateOf(d, 'props')),
      unknownEvents: d.api.unknown?.events ?? [], nativeHandlers: d.api.native_handlers ?? [],
      mappedNative: (d.mapping ?? []).filter((r) => r.name_kind === 'native').flatMap((r) => r.name) }
  }
  const c = contract()
  if (adapter === 'vue' && c) return { props: Object.keys(c.props), events: c.events, slots: c.slots, inherited: [], missing: {}, values: c.props, aliases: [], unsupported: {}, renamed: {}, weak: mismatch, sure: {}, shaky: false }
  return fromView()
}

/** Skips a quoted string or a balanced bracket pair that starts at `i`; returns the position after it. */
function skip(text, i) {
  const open = text[i]
  if (open === '"' || open === "'" || open === '`') {
    for (let j = i + 1; j < text.length; j++) { if (text[j] === '\\') j++; else if (text[j] === open) return j + 1 }
    return text.length
  }
  let depth = 0
  for (let j = i; j < text.length; j++) {
    if (text[j] === '"' || text[j] === "'" || text[j] === '`') { j = skip(text, j) - 1; continue }
    if ('{(['.includes(text[j])) depth++
    else if ('})]'.includes(text[j]) && --depth === 0) return j + 1
  }
  return text.length
}

/** Opening and closing tags of markup or JSX, with their attributes. A scanner, not a parser. */
function* tags(text) {
  const open = /<(\/?)([A-Za-z][\w.:-]*)/g
  let match
  while ((match = open.exec(text))) {
    const [, closing, tag] = match
    let i = open.lastIndex
    const before = text[match.index - 1] ?? ''
    // `useState<Order>`, `a<b` and a tag inside a string are not tags.
    if (!closing && (/['"`]/.test(before) || (/[\w$)\]]/.test(before) && !/^x-|^i-/.test(tag)))) continue
    const line = text.slice(0, match.index).split('\n').length
    if (closing) { yield { closing: true, tag, line, attrs: [] }; continue }
    // `<ITable<Person>`: the type argument is not an attribute.
    if (!closing && text[i] === '<') for (let depth = 0; i < text.length; i++) { if (text[i] === '<') depth++; else if (text[i] === '>' && text[i - 1] !== '=' && --depth === 0) { i++; break } }
    const attrs = []
    let selfClosing = false
    const lineAt = (at) => text.slice(0, at).split('\n').length
    while (i < text.length) {
      while (/\s/.test(text[i] ?? '')) i++
      if (text[i] === '>') { i++; break }
      if (text[i] === '/' && text[i + 1] === '>') { selfClosing = true; i += 2; break }
      if (text[i] === '{') {
        const end = skip(text, i)
        const inner = text.slice(i + 1, end - 1).trim()
        // `{...rest}` and Blade's `{{ $attributes }}` hide the names; `{value}` is Svelte and Astro for value={value}.
        if (inner.startsWith('...') || inner.startsWith('{')) attrs.push({ name: '{spread}', expr: inner, value: null, line: lineAt(i) })
        else if (/^[A-Za-z_$][\w$]*$/.test(inner)) attrs.push({ name: inner, expr: inner, value: null, line: lineAt(i) })
        i = end
        continue
      }
      if (text[i] === '(') { i = skip(text, i); continue }
      const name = text.slice(i).match(/^[^\s=/>{}()'"]+/)?.[0]
      if (!name) { i++; continue }
      i += name.length
      let value = null
      let expr = null
      let literal = false
      const eq = text.slice(i).match(/^\s*=\s*/)?.[0]
      if (eq) {
        i += eq.length
        if (text[i] === '"' || text[i] === "'") { const end = skip(text, i); value = text.slice(i + 1, end - 1); literal = !value.includes('{{'); i = end }
        else if (text[i] === '{') { const end = skip(text, i); expr = text.slice(i + 1, end - 1); i = end }
        else { value = text.slice(i).match(/^[^\s>]*/)[0]; literal = true; i += value.length }
      }
      attrs.push({ name, value, expr, literal, line: lineAt(i) })
    }
    open.lastIndex = i
    yield { tag, attrs, selfClosing, line }
  }
}

/** Local name -> what it is and where from, for every import of the file. */
function importsOf(text) {
  const found = new Map()
  for (const m of text.matchAll(/^\s*import\s+(?:type\s+)?([\w$]+)?\s*,?\s*(\{[^}]*\}|\*\s*as\s+[\w$]+)?\s*from\s*['"]([^'"]+)['"]/gm)) {
    const [, byDefault, rest, from] = m
    const line = text.slice(0, m.index + m[0].length).split('\n').length
    if (byDefault) found.set(byDefault, { name: byDefault, from, line })
    if (rest?.startsWith('*')) found.set(rest.split(/\s+/).at(-1), { name: '*', from, line })
    else for (const part of rest?.slice(1, -1).split(',') ?? []) {
      const [name, local = name] = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)
      if (name) found.set(local, { name, from, line, type: /^type\s/.test(part.trim()) || /^\s*import\s+type\b/.test(m[0]) })
    }
  }
  // `const Btn = IButton` is the same component under another name.
  for (const [, alias, name] of text.matchAll(/^\s*const\s+([A-Z][\w$]*)\s*=\s*([A-Z][\w$]*)\s*;?\s*$/gm)) if (found.has(name) && !found.has(alias)) found.set(alias, { ...found.get(name), alias: true })
  return found
}

/** What the script part of a file shows without a compiler: what it imports, and rules whose validator has too narrow a type. */
function checkScript(text, imports, adapter, proj, reg, report) {
  for (const { name, from, line, type, alias } of imports.values()) {
    const source = libraryOf(from)
    if (!source || alias) continue
    const p = proj.installed[source]
    const others = Object.keys(proj.installed).filter((a) => a !== source)
    if (!p && others.length) report(line, 'WARN', `${from} is not installed here (installed: ${others.join(', ')})`, 'adapter-package-mismatch')
    else if (['vue', 'svelte'].includes(adapter) && source !== adapter) report(line, 'WARN', `${from} is the package of another framework than this file`, 'adapter-package-mismatch')
    const names = name !== '*' && p?.dir && exportsOf(p.dir, source)
    if (!names || names.has(name) || name === 'default') continue
    const component = /^I[A-Z]/.test(name) && !type ? componentName(name) : null
    if (component && reg.dir && !reg.mismatch(source) && reg.detail(component, source)?.status === 'missing')
      report(line, 'ERROR', `${from} ${p.version} does not export "${name}": ${source} does not have ${component}; \`find ${component}\` names what to use`, source === 'react' && component === 'form' ? 'react-form-missing' : undefined)
    else report(line, 'ERROR', `${from} ${p.version} does not export "${name}"${type || declared(proj, source, name) ? `; \`type ${name}\` prints it` : ''}`, type || !component ? 'type-not-exported' : undefined)
  }
  if (adapter === 'react' || adapter === 'svelte' || !proj.installed.vue || reg.mismatch('vue')) return
  // Only when the registry says that the value is `unknown`.
  if (!/validator\?: \(\w+: FormRule, value: unknown/.test(reg.dir ? reg.detail('form', 'vue')?.signatures?.types?.FormRule ?? '' : '')) return
  for (const m of text.matchAll(/\bvalidator\s*:?\s*(?:async\s*)?\(\s*[\w$]+\s*(?::[^,)]+)?,\s*[\w$]+\s*:\s*([^,)=]+?)\s*[,)]/g))
    if (!['unknown', 'any'].includes(m[1])) report(text.slice(0, m.index).split('\n').length, 'WARN', `the value of a rule's validator is \`unknown\`, not \`${m[1]}\`: the type check refuses the narrower type`, 'rule-validator-value')
}

const libraryOf = (from) => from.match(/^@ispa-tech\/element-(vue|react|svelte|astro)$/)?.[1]

const adapterOfFile = (file) => file.endsWith('.blade.php') ? 'blade' : ({ vue: 'vue', tsx: 'react', jsx: 'react', svelte: 'svelte', astro: 'astro', html: 'html' })[file.split('.').pop()] ?? null

function checkFile(file, adapter, proj, reg, options, used) {
  const found = []
  const report = (line, level, text, id) => found.push({ level, text: `${file}:${line} ${level} ${text}${id ? ` [${id}]` : ''}` })
  const original = textOf(file)
  // Comments are blanked, not removed, so that line numbers stay. `image/*` is not the start of one.
  const text = original.replace(/<!--[\s\S]*?-->|\{\{--[\s\S]*?--\}\}|(?<=^|[\s{;(,])\/\*[\s\S]*?\*\/|^[ \t]*\/\/.*$/gm, (c) => c.replace(/[^\n]/g, ' '))
  if (adapter === 'html') return checkHtml(text, proj, report, found, used)
  const imports = adapter === 'blade' ? new Map() : importsOf(text)
  const library = libraryOf
  if (adapter !== 'blade') checkScript(text, imports, adapter, proj, reg, report)
  if (adapter === 'script') return { found, checked: imports.size, by: 'imports and form rules only' }
  const parsed = options.scan ? null : parsedTags(proj.root, adapter, file, original)
  const once = new Set()
  const unknown = (line, key, message) => { if (!once.has(key)) { once.add(key); report(line, 'UNKNOWN', message) } }
  const exists = (name) => reg.contracts().includes(name) || ADAPTERS.some((a) => reg.detail(name, a))
  const stack = []
  let checked = 0
  const fileAdapter = adapter
  for (const { tag, attrs, closing, selfClosing, line } of parsed?.tags ?? tags(text)) {
    adapter = fileAdapter
    let exportedByLibrary = false
    if (closing) { const at = stack.map((s) => s.tag).lastIndexOf(tag); if (at >= 0) stack.length = at; continue }
    let name = null
    let sure = false // the tag can only be the library's
    if (adapter === 'blade') {
      if (tag.startsWith('x-ispa::')) { name = tag.slice(8); sure = true }
      if (tag === 'x-dynamic-component') unknown(line, tag, '<x-dynamic-component> is chosen at run time: not checked')
    } else {
      const [head, member] = tag.split('.')
      const imported = imports.get(head)
      if (imported && library(imported.from)) {
        name = componentName(member ?? imported.name)
        sure = true
        adapter = library(imported.from)
        const p = proj.installed[adapter]
        exportedByLibrary = Boolean(p?.dir && exportsOf(p.dir, adapter)?.has(member ?? imported.name))
      }
      else if (adapter === 'vue' && /^i-/.test(tag)) name = componentName(tag)
      else if (/^I[A-Z]/.test(tag)) {
        if (imported) unknown(line, tag, `<${tag}> is imported from "${imported.from}", not from the library (a wrapper or a re-export): not checked`)
        else if (adapter === 'vue') name = componentName(tag)
      }
      if (adapter === 'vue' && tag === 'component') unknown(line, tag, '<component :is> is chosen at run time: not checked')
    }
    const parent = stack.at(-1)?.known
    const slotAttr = adapter === 'vue' && tag === 'template' ? attrs.map((a) => a.name.match(/^(?:#|v-slot:)(.+)/)?.[1]).find(Boolean)
      : adapter === 'blade' && /^x-slot(:|$)/.test(tag) ? (tag.split(':')[1] ?? attrs.find((a) => a.name === 'name')?.value) : null
    const slot = slotAttr?.split('.')[0]
    if (slot?.startsWith('[')) unknown(line, `slot${line}`, `the slot name ${slot} is computed: not checked`)
    else if (slot && parent?.slots && !parent.slots.includes(slot) && !parent.slots.map(kebab).includes(slot))
    {
      // A contract slot that was not found may still be read by the parent component or printed from a variable: not an error.
      const open = !parent.sure.slots || (parent.missing.slots ?? []).some((m) => m === slot || kebab(m) === slot)
      report(line, open ? 'UNKNOWN' : parent.weak ? 'WARN' : 'ERROR', `<${parent.tag}> lists no slot "${slot}"; listed: ${parent.slots.join(' ') || 'none'}${open ? '. Look for it in the source of the installed package' : ''}`)
    }
    let known = null
    if (name) {
      const api = knowledge(reg, proj, name, adapter)
      if (api?.unavailable) report(line, adapter === 'blade' ? 'UNKNOWN' : sure ? 'ERROR' : 'WARN', `<${tag}> is not available on ${adapter}: ${api.unavailable}`)
      else if (api?.unreadable) unknown(line, tag, `<${tag}>: ${api.unreadable}; read \`types ${name}\``)
      else if (api) { known = { ...api, tag, name }; checked++; used.set(name, api.entry) }
      else if (!reg.dir) unknown(line, tag, `<${tag}>: no evidence without the contracts; rely on the type check`)
      else if (exists(name)) unknown(line, tag, `<${tag}>: no registry entry for ${adapter} in ${reg.version}; rely on the type check or read \`types ${name}\``)
      else if (exportedByLibrary) unknown(line, tag, `<${tag}> is exported by the package and has no registry entry: rely on the type check`)
      else if (adapter === 'blade' && proj.installed.blade?.dir && existsSync(join(proj.installed.blade.dir, 'resources/views/components', `${name}.blade.php`))) unknown(line, tag, `<${tag}> is a view of the installed package without a registry entry: read the view`)
      else report(line, adapter === 'blade' ? 'UNKNOWN' : sure && !reg.mismatch(adapter) ? 'ERROR' : 'WARN', `<${tag}> is not a component of ${reg.version}`)
    }
    if (known) {
      for (const attr of attrs) checkAttribute(attr, known, adapter, report)
      checkTag(known, attrs, adapter, line, text, report)
    }
    if (!selfClosing && !VOID.has(tag.toLowerCase())) stack.push({ tag, known })
  }
  return { found, checked, by: parsed?.by ?? 'text scanner' }
}

/** What one tag as a whole shows: a dialog that nobody closes, a failed submit that is half handled. */
function checkTag(known, attrs, adapter, line, text, report) {
  const { tag, name } = known
  const has = (...names) => attrs.some((a) => names.includes(a.name))
  if (has('{spread}', 'v-bind', 'v-on')) return
  if (adapter === 'react' && ['modal', 'drawer'].includes(name) && has('open') && !has('onClose', 'onCancel'))
    report(line, 'WARN', `<${tag}> has "open" and no "onClose": the dialog does not close itself`, 'react-dialog-never-closes')
  if (adapter === 'vue' && name === 'form' && has('@finish-failed', '@finishFailed') && /outOfDate/.test(known.signatures?.types?.ValidateErrorInfo ?? '') && !/outOfDate/.test(text))
    report(line, 'SUGGESTION', `<${tag}> handles finishFailed and this file never reads \`outOfDate\`: such a submit has no field errors to show`, 'form-out-of-date')
  if (adapter === 'blade' && name === 'form') {
    const body = text.split('\n').slice(line - 1).join('\n').split(/<\/x-ispa::form>/)[0]
    if (/@csrf\b|@method\(/.test(body)) report(line, 'SUGGESTION', `<${tag}> writes the CSRF token and the _method field itself: @csrf and @method are not needed`, 'blade-double-csrf')
  }
}

/** The kinds of value a declared type takes, or null when that cannot be told from its text. */
function kindsOf(type, types = {}, depth = 0) {
  if (!type || depth > 4) return null
  const members = []
  let at = 0
  let level = 0
  const clean = type.replace(/\/\*[\s\S]*?\*\//g, '').trim()
  for (let i = 0; i <= clean.length; i++) {
    if ('({[<'.includes(clean[i] ?? ' ')) level++
    else if (')}]'.includes(clean[i] ?? ' ') || (clean[i] === '>' && clean[i - 1] !== '=')) level--
    else if (i === clean.length || (clean[i] === '|' && level === 0)) { members.push(clean.slice(at, i).trim()); at = i + 1 }
  }
  const kinds = { texts: [], other: [] }
  for (const member of members.filter(Boolean)) {
    if (/^'[^']*'$|^"[^"]*"$/.test(member)) kinds.texts.push(member.slice(1, -1))
    else if (/^(true|false|boolean)$/.test(member)) kinds.other.push('boolean')
    else if (/^(number|-?\d+(\.\d+)?)$/.test(member)) kinds.other.push('number')
    else if (member === 'Date') kinds.other.push('Date')
    else if (/^(null|undefined)$/.test(member)) continue
    else if (/^[A-Z]\w*$/.test(member) && types[member]) { const inner = kindsOf(types[member], types, depth + 1); if (!inner) return null; kinds.texts.push(...inner.texts); kinds.other.push(...inner.other) }
    else return null
  }
  return kinds
}

/** The text of a value that is written in the file, also as `:x="'a'"` or `x={'a'}`; null when it is computed. */
function literalOf({ value, expr, literal }, bound) {
  if (!bound && literal) return value
  return (expr ?? (bound ? value : null))?.match(/^\s*(['"`])([^'"`$]*)\1\s*$/)?.[2] ?? null
}

function checkAttribute(attr, known, adapter, report) {
  const { name: raw, value, expr, line } = attr
  const names = known.mapping?.filter((row) => row.contract && row.status !== 'unsupported' && row.name)
  /** What the registry's mapping calls a contract name here. */
  const ownName = (contract) => { const row = names?.find((x) => x.contract === contract); return row ? `; here ${row.status === 'different' || row.status === 'partial' ? 'the job is done by' : 'it is'} ${[row.name].flat().map((n) => `"${n}"`).join(' or ')}` : '' }
  const { tag, props, events, slots, inherited, missing, values, aliases, unsupported, renamed, weak } = known
  const vue = adapter === 'vue'
  const blade = adapter === 'blade'
  const dom = vue || blade
  const error = weak ? 'WARN' : 'ERROR'
  // An event, and any name on Blade, is an error only when the registry says that its list is confirmed and compared.
  const eventError = known.sure.events ? error : 'UNKNOWN'
  const propError = known.shaky || (blade && !known.sure.props) ? 'UNKNOWN' : error
  const notConfirmed = (level) => (level === 'UNKNOWN' ? '. The list is not confirmed for this entry: read the declarations of the installed package' : '')
  const unknown = (what) => report(line, 'UNKNOWN', `<${tag}> ${what}: not checked`)
  if (raw === '{spread}') return unknown(`attributes from {${expr}}`)
  // A listener for a name the registry could not settle, or for a handler that only the framework declares.
  const listener = dom ? raw.match(/^(?:@|v-on:|x-on:)([\w:-]+)/)?.[1] : /^on[A-Za-z]/.test(raw) ? raw : /^on:\w/.test(raw) ? raw.slice(3) : null
  if (listener) {
    const event = camel(listener)
    const bare = dom ? event : event.replace(/^on([A-Za-z])/, (_, c) => c.toLowerCase())
    const native = known.nativeHandlers?.find((h) => h.toLowerCase() === (dom ? `on${event}` : listener).toLowerCase())
    // The mapping may name the native handler as the way to do the job (a press of a Svelte button): that one is right.
    if (native && known.mappedNative.includes(native)) return
    if (native)
      return report(line, 'UNKNOWN', `<${tag}> "${raw}" is a native handler of the framework, not an event of the component: it may not fire for what the component does${known.name === 'select' && bare === 'select' ? '. The choice is reported by "onChange"' : ''}`, known.name === 'select' && bare.toLowerCase() === 'select' ? 'select-onselect' : undefined)
    if (!events?.includes(listener) && known.unknownEvents?.some((u) => u.toLowerCase() === bare.toLowerCase()))
      return report(line, 'UNKNOWN', `<${tag}> "${raw}": the registry does not establish this event for ${adapter}; test it`)
  }
  // Laravel merges an attribute bag given this way into the attributes of the tag.
  if (blade && raw === ':attributes') return unknown(`attributes from ${raw}="${value}"`)
  if (vue && (raw === 'v-bind' || raw === 'v-on')) return unknown(`attributes from ${raw}="${value}"`)
  if (dom && /^(v-bind:|v-on:|v-slot:|:|@|#)\[/.test(raw)) return unknown(`the computed name ${raw}`)
  let name = raw
  let bound = false
  if (dom) {
    if (blade) {
      const custom = raw.match(/^(?:x-on:|@)(ispa-[\w-]+)/)?.[1]
      if (custom && events && !events.includes(custom)) report(line, eventError, `<${tag}> lists no "${custom}" event; listed: ${events.join(' ') || 'none'}${notConfirmed(eventError)}`)
      const event = raw.match(/^(?:x-on:|@)([a-z][\w-]*)/)?.[1]
      if (event && !events?.includes(event) && events?.includes(`ispa-${event}`)) report(line, 'WARN', `<${tag}> sends "ispa-${event}", not "${event}"`, 'blade-event-prefix')
      if (/^(x-|wire:|@|::|\$|\{)/.test(raw)) return
    }
    if (vue) {
      const model = raw.match(/^v-model(?::([\w-]+))?(?:\.[\w.]+)?$/)
      if (model) {
        const prop = camel(model[1] ?? 'model-value')
        if (!props.includes(prop)) report(line, propError, `<${tag}> has no prop "${prop}", so v-model${model[1] ? `:${model[1]}` : ''} does nothing${notConfirmed(propError)}`)
        return
      }
      const on = raw.match(/^(?:@|v-on:)([\w:-]+)/)
      if (on) {
        if (on[1].startsWith('vue:')) return
        const event = on[1].split(':').map(camel).join(':')
        if (events && !events.includes(event) && !DOM_EVENTS.has(event.toLowerCase())) report(line, eventError, `<${tag}> lists no emitted "${event}"; listed: ${events.join(' ') || 'none'}${notConfirmed(eventError)}`)
        return
      }
      if (/^(v-|#)/.test(raw)) return
    }
    if (/^(:|v-bind:|\.)/.test(raw)) { name = raw.replace(/^(v-bind:|:\$?|\.)/, '').split('.')[0]; bound = true }
    if (/^(data|aria)-/.test(name)) {
      if (name !== 'aria-label' || !props.includes('ariaLabel')) return
    }
    name = camel(name)
  } else if (/^(data-|aria-|on:|use:|transition:|client:|set:|class:|style:)/.test(name)) return
  else if (name.startsWith('bind:')) { name = name.slice(5); bound = true; if (name === 'this') return }
  if (/^(x-ispa::|i-|I)[Bb]utton$/.test(tag) && name === 'type' && literalOf(attr, bound) !== null && !['button', 'submit', 'reset'].includes(literalOf(attr, bound)))
    return report(line, error, `<${tag}> type="${literalOf(attr, bound)}": type is not the look; use variant`, 'type-is-not-the-look')
  if (renamed[name]) return report(line, 'WARN', `<${tag}> "${raw}" is written "${renamed[name]}" in the ${adapter} package`)
  const old = Object.entries(values ?? {}).find(([, spec]) => spec.deprecated_alias === name)?.[0]
  if (old) report(line, 'WARN', `<${tag}> "${raw}" is deprecated; use ${old}`, 'deprecated-api')
  const isProp = props.includes(name)
  const given = literalOf(attr, bound)
  const dead = known.deprecated?.find((x) => x.prop === name && (x.value === undefined ? isProp && !old : x.value === given))
  if (dead) report(line, 'WARN', `<${tag}> ${dead.value === undefined ? `"${raw}"` : `${name}="${dead.value}"`} is deprecated${dead.since ? ` since ${dead.since}` : ''}; use ${dead.value === undefined ? '' : 'the prop '}"${dead.replacement}"`, 'deprecated-api')
  if (known.signatures?.props?.[name]?.deprecated && !dead && !old) report(line, 'WARN', `<${tag}> "${raw}" is deprecated: ${known.signatures.props[name].deprecated}`, 'deprecated-api')
  if (!isProp && ((name === 'className' && adapter !== 'react') || (raw === 'class' && adapter === 'react')))
    return report(line, 'WARN', `<${tag}> "${raw}" is written "${adapter === 'react' ? 'className' : 'class'}" in ${adapter}`, 'class-attribute-name')
  if (vue && name === 'value' && !isProp && props.includes('modelValue'))
    return report(line, 'WARN', `<${tag}> has no prop "value": the value of the field is v-model`, 'vue-value-without-model')
  const isEvent = !dom && events?.includes(name)
  const isSlot = !dom && slots?.includes(name)
  if (!isProp && !isEvent && !isSlot) {
    if (NATIVE.has(name.toLowerCase()) || inherited.includes(name)) return
    const handler = !dom && /^on[A-Za-z]/.test(name)
    if (handler && DOM_EVENTS.has(name.slice(2).toLowerCase())) return
    const absent = [...(missing.props ?? []), ...(missing.events ?? []), ...(missing.slots ?? [])]
    if (absent.includes(name) || (handler && absent.includes(name.replace(/^on([A-Z])/, (_, c) => c.toLowerCase())))) {
      const level = handler || missing.events?.includes(name) ? eventError : propError
      return report(line, level, `<${tag}> "${raw}" is a contract (Vue) name that the ${adapter} package does not use${ownName(absent.includes(name) ? name : name.replace(/^on([A-Z])/, (_, c) => c.toLowerCase())) || '; find its own name with `types`'}${notConfirmed(level)}`, vue ? undefined : 'vue-name-in-other-adapter')
    }
    // Typed adapters also take the attributes of their root element, which no list here holds: a warning, and the type check decides.
    if (handler) return report(line, known.sure.events ? 'WARN' : 'UNKNOWN', `<${tag}> "${raw}" is not a listed event (${events?.join(' ') || 'none'}); confirm with \`types\``)
    const level = dom ? propError : known.shaky ? 'UNKNOWN' : 'WARN'
    return report(line, level, `<${tag}> has no prop "${raw}"${level === 'ERROR' ? ' (it would only be written to the root element)' : '; confirm with `types`'}${notConfirmed(level)}`)
  }
  const allowed = values?.[name]?.values
  const text = given
  if (adapter === 'react' && isEvent && expr) checkReactHandler(tag, name, expr, known, line, report)
  // The declared type of the adapter itself says more than the contract's list.
  const kinds = isProp && text ? kindsOf(known.signatures?.props?.[name]?.type, known.signatures?.types) : null
  if (kinds && !blade && (kinds.texts.length || kinds.other.length)) {
    if (kinds.texts.includes(text)) return
    const sure = known.propsVerified ? error : 'WARN'
    const old = aliases.some((a) => a.prop === name && a.value === text)
    if (!kinds.texts.length && !kinds.other.includes('boolean') && kinds.other.includes('number') && text.trim() !== '' && !Number.isNaN(Number(text)))
      return report(line, 'WARN', `<${tag}> ${name}="${text}" is a text; the ${adapter} package takes a number: bind the value`)
    if (kinds.other.includes('boolean') && !kinds.texts.length) {
      // `disabled="disabled"` is true in a template of Vue.
      if (vue && kebab(name) === kebab(text)) return
      return report(line, sure, `<${tag}> ${name}="${text}" is a text, and a text counts as true: bind the value`, 'boolean-as-text')
    }
    if (!old) return report(line, sure, `<${tag}> ${name}="${text}" is not ${kinds.texts.length ? `one of ${kinds.texts.join(', ')}` : `a ${kinds.other.join(' or ')}`}`, kinds.other.includes('Date') ? 'react-date-as-text' : undefined)
  }
  // `:cols="4"` is as plain as a text.
  const number = text === null && (bound || expr !== null) ? /^\{?\s*(-?\d+(?:\.\d+)?)\s*\}?$/.exec(value ?? expr ?? '')?.[1] : undefined
  if (allowed && number !== undefined && allowed.map(String).includes(number)) return
  const computed = text === null && (bound || expr !== null || Boolean(value?.includes('{{')))
  if (allowed && computed) return unknown(`the computed value of "${name}" (allowed: ${allowed.join(', ')})`)
  // Outside Vue the list of values is the contract's, which another adapter need not follow to the letter.
  if (allowed && text !== null && text !== '' && !allowed.map(String).includes(text) && !aliases.some((a) => a.prop === name && a.value === text))
  {
    // The adapter's own type wins over the contract's list: `placement` may take more names in one package than in the contract.
    let own = known.signatures?.props?.[name]?.type ?? ''
    for (const [type, body] of Object.entries(known.signatures?.types ?? {})) own = own.replace(new RegExp(`\\b${type}\\b`, 'g'), () => body)
    if (/\b[A-Z]\w*Placement\b/.test(own)) return unknown(`"${name}"="${text}" is not in the contract's list, but the type of the ${adapter} package is wider`)
    if (!own.includes(`'${text}'`)) report(line, vue ? error : 'WARN', `<${tag}> ${name}="${text}" is not one of ${allowed.join(', ')}`)
  }
  if (text !== null && unsupported[name]?.includes?.(text)) report(line, error, `<${tag}> ${name}="${text}" is not drawn by the ${adapter} package`)
}

/** `onChange={setName}` on a field that gives the browser event, and `e.target` on one that gives the value. */
function checkReactHandler(tag, name, expr, known, line, report) {
  const type = known.signatures?.events?.[name]?.type ?? ''
  if (name !== 'onChange' || !type) return
  const [, first, body] = expr.match(/^\s*(?:async\s*)?\(?\s*([\w$]+)\s*(?::[^)]*)?\)?\s*=>\s*([\s\S]*)$/) ?? []
  if (/ChangeEventHandler|ChangeEvent</.test(type)) {
    if (/^\s*set[A-Z]\w*\s*$/.test(expr) || (first && new RegExp(`^set[A-Z]\\w*\\(\\s*${first.replace(/\$/g, '\\$&')}\\s*\\)$`).test(body.trim())))
      report(line, 'WARN', `<${tag}> gives the browser event to ${name}, not the value: read event.target.value`, 'react-event-as-value')
  } else if (first && /^\(+\s*\w+: (?!\w*Event)/.test(type) && new RegExp(`\\b${first.replace(/\$/g, '\\$&')}\\??\\.(?:target|currentTarget)\\b`).test(body))
    report(line, 'WARN', `<${tag}> gives the value to ${name}, not an event: \`${first}.target\` does not exist`, 'react-value-as-event')
}

/** Plain HTML has no types. The class names are in the shipped CSS, the tags in the package README. Attributes are not read. */
function checkHtml(text, proj, report, found, used) {
  const html = proj.installed.html?.dir
  const css = proj.npmDir('@ispa-tech/element-css')
  const sheets = [html && join(html, 'dist/element.css'), ...(css && existsSync(join(css, 'dist')) ? readdirSync(join(css, 'dist')).filter((f) => f.endsWith('.css')).map((f) => join(css, 'dist', f)) : [])]
  const classes = new Set(sheets.filter((f) => f && existsSync(f)).flatMap((f) => [...textOf(f).matchAll(/\.(ispa-[\w-]+)/g)].map((m) => m[1])))
  const readme = html && existsSync(join(html, 'README.md')) ? textOf(join(html, 'README.md')) : ''
  const known = new Set([...readme.matchAll(/<(ispa-[a-z-]+)/g)].map((m) => m[1]))
  if (!classes.size) {
    report(1, 'UNKNOWN', 'neither element-html nor element-css is installed with its dist folder: ispa- classes and tags are not checked')
    for (const { tag, closing } of tags(text)) if (!closing && tag.startsWith('ispa-')) used.set(tag, null)
    return { found, checked: 0 }
  }
  let checked = 0
  for (const { tag, attrs, closing, line } of tags(text)) {
    if (closing) continue
    if (tag.startsWith('ispa-')) {
      used.set(tag, null)
      checked++
      if (known.size && !known.has(tag)) report(line, 'UNKNOWN', `<${tag}> is not a tag that the element-html README names`)
    }
    for (const attr of attrs.filter((a) => a.name === 'class' && a.value))
      for (const name of attr.value.split(/\s+/).filter((n) => /^ispa-[\w-]+$/.test(n))) {
        checked++
        if (classes.has(name)) continue
        // A default choice can have a modifier class without a rule of its own, so only a warning there.
        const modifier = name.includes('--') && classes.has(name.split('--')[0])
        report(attr.line, modifier ? 'WARN' : 'UNKNOWN', `class "${name}" has no style in the installed version${modifier ? ' (a typo, or a default choice; compare with `show <component> --example`)' : ' (check the spelling against the stylesheet and `show <component> --example`)'}`)
      }
  }
  return { found, checked, note: 'attributes of the tags and ispa: events (compare with `show <component> --example` and the README)' }
}

const LEVELS = { ERROR: 'errors', WARN: 'warnings', SUGGESTION: 'suggestions', UNKNOWN: 'unknown' }

function check(options, proj, reg) {
  const files = options._.slice(1)
  if (!files.length) throw new Fail('check needs at least one file')
  const out = []
  let errors = 0
  const byAdapter = new Map()
  for (const given of files) {
    const file = resolve(pathArg(options.root) ?? '.', pathArg(given))
    if (!existsSync(file)) throw new Fail(`no file ${file}`)
    const script = /\.(js|mjs|ts|mts)$/.test(file)
    const adapter = script ? 'script' : options.adapter ?? adapterOfFile(file)
    if (!adapter) { out.push(`${given}: not checked (unknown kind of file; pass --adapter)`); continue }
    if (!byAdapter.has(adapter)) out.push(...versionWarnings(reg, proj, adapter).map((w) => w.split('\n')[0]))
    if (!byAdapter.has(adapter)) byAdapter.set(adapter, new Map())
    if (!reg.dir) out.push(`no contracts installed: only imports${adapter === 'blade' ? ' and the installed views' : ''} can be checked.`)
    const result = checkFile(file, adapter, proj, reg, options, byAdapter.get(adapter))
    const count = (level) => result.found.filter((f) => f.level === level).length
    errors += count('ERROR')
    out.push(...result.found.map((f) => f.text.replace(file, () => given)))
    const what = { html: 'tags and classes', script: 'imports' }[adapter] ?? 'component tags'
    out.push(`${given}: ${result.checked} ${what} checked (${adapter}${result.by && !script ? `, read with ${result.by}` : ''}); ${Object.entries(LEVELS).filter(([level]) => level !== 'SUGGESTION' || count(level)).map(([level, word]) => `${count(level)} ${word}`).join(', ')}`)
    if (result.note) out.push(`  not checked: ${result.note}`)
  }
  // The styles and scripts belong to the project, so they are looked for once, after the files.
  for (const [adapter, used] of byAdapter) for (const { level, text, id } of projectFindings(adapter, used, proj)) out.push(`project ${level} ${text} [${id}]`)
  if (out.some((l) => /\[[a-z-]+\]$/.test(l))) out.push('[id]: `mistakes <id>` prints the wrong and the right example.')
  out.push('ERROR: not in the installed version. WARN: likely wrong. UNKNOWN: cannot be told from the text. This is no type check: run that, the build and the browser too.')
  return { text: out.join('\n'), code: errors ? 1 : 0 }
}

/** The recorded mistakes: the list of an adapter or component, or one record with its examples. */
function mistakes(options, proj, reg) {
  const asked = options._[1]
  const all = readJson(new URL('../data/mistakes.json', import.meta.url)).mistakes
  const one = all.find((m) => m.id === asked)
  if (one) {
    const example = (word) => Object.entries(one[word]).flatMap(([path, text], i) => [`${i ? 'with' : word}, ${path}:`, text.trimEnd()])
    return [`${one.id} (${one.adapters.join(', ')}${one.component ? `; ${one.component}` : ''}), ${one.severity}, confidence ${one.confidence}`, one.description,
      ...example('wrong'), ...example('right'), `found by: ${one.detection.by === 'check' ? `check, as ${one.detection.level}` : one.detection.note}`,
      `source: ${one.evidence.map((e) => e.file ?? e.package).join(', ')}`].join('\n')
  }
  const adapter = options.adapter ?? (Object.keys(proj.installed).length === 1 ? Object.keys(proj.installed)[0] : null)
  const name = asked && resolveName(reg, asked, adapter)
  if (asked && !all.some((m) => m.component === name) && reg.dir && !reg.contracts().includes(name)) throw new Fail(`no mistake or component "${asked}"`)
  const list = all.filter((m) => (!adapter || m.adapters.includes(adapter)) && (!name || m.component === name))
  if (!list.length) return `no mistake is recorded for ${name ?? adapter}${name && adapter ? ` on ${adapter}` : ''}`
  return [...list.map((m) => `${m.id}${m.component && !name ? ` (${m.component})` : name ? ` (${name})` : ''}: ${m.description}`), 'mistakes <id> prints the wrong and the right example.'].join('\n')
}

export function run(argv) {
  const options = parseArgs(argv)
  const command = options._[0]
  if (!command || options.help) return { text: HELP, code: 0 }
  const commands = { setup, list, find, map, show, type, types, contract, check, mistakes }
  if (command !== 'adapters' && command !== 'pattern' && !commands[command]) throw new Fail(`unknown command "${command}"\n${HELP}`)
  const proj = project(options)
  if (command === 'adapters') return { text: showAdapters(options, proj), code: 0 }
  // Reads only its own files: no registry and no installed package is needed.
  if (command === 'pattern') return { text: pattern(options._.slice(1), options.adapter, (a) => proj.installed[a]?.version), code: 0 }
  const reg = registry(options, proj)
  const result = commands[command](options, proj, reg)
  return typeof result === 'string' ? { text: result, code: 0 } : result
}

try {
  const { text, code } = run(process.argv.slice(2))
  process.stdout.write(`${text}\n`)
  process.exitCode = code
} catch (error) {
  process.stderr.write(`element-lookup: ${error instanceof Fail ? error.message : error.stack}\n`)
  process.exitCode = 2
}
