#!/usr/bin/env node
// Looks up the iSPA Element API of the version that a project has installed. Node 20 or later, no dependencies, reads only.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const HELP = `element-lookup <command> [options]

  adapters                        frameworks, installed @ispa-tech packages and the registry that matches them
  list [--grep word] [--all]      components of the registry (--all also names those that only have a contract)
  show <component>                API of one component on one adapter (--example, --notes, --field <name>)
  types <component>               the props as the installed package declares them
  contract <component> [--body]   the component contract, which describes the Vue API
  check <file...>                 names in a source file that the installed version does not have

Options: --adapter vue|react|svelte|html|astro|blade   --root <project folder>   --contracts <element-contracts folder>`

const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const FRAMEWORKS = ['vue', 'nuxt', 'react', 'next', 'svelte', '@sveltejs/kit', 'astro', 'alpinejs', 'tailwindcss', 'typescript']
// Fields of a detail file that `show` prints itself. Any other field is listed by name, so that a newer registry stays readable.
const KNOWN_FIELDS = new Set(['schema', 'name', 'adapter', 'status', 'package', 'import', 'use', 'styles', 'source', 'api', 'exports', 'aliases',
  'unsupported_values', 'example', 'contract', 'deprecated', 'dependencies', 'reason'])
const NATIVE = new Set(('accept action alt autocapitalize autocomplete autofocus checked class cols command commandfor closedby dir disabled download draggable ' +
  'enctype enterkeyhint for form height hidden href id inputmode key lang list loading max maxlength method min minlength multiple name novalidate open ' +
  'pattern placeholder popover popovertarget readonly ref rel required role rows selected size spellcheck src step style tabindex target title type value width ' +
  'classname htmlfor tabindex autocomplete readonly maxlength minlength autofocus defaultvalue defaultchecked').split(' '))
const DOM_EVENTS = new Set(('click dblclick mousedown mouseup mouseenter mouseleave mousemove mouseover mouseout pointerdown pointerup pointerenter pointerleave ' +
  'keydown keyup keypress focus blur focusin focusout input change submit reset paste copy cut scroll wheel touchstart touchend touchmove contextmenu ' +
  'drag dragstart dragend dragover dragenter dragleave drop animationend transitionend compositionstart compositionend invalid select').split(' '))
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '))

class Fail extends Error {}

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const readJson = (file) => (existsSync(file) ? json(file) : null)
const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const pascal = (name) => camel(`-${name}`)
// 'IFormItem', 'i-form-item', 'x-ispa::form-item' and 'form-item' all name the contract 'form-item'.
const componentName = (text) => kebab(text.replace(/^<|\/?>$/g, '').replace(/^x-ispa::/, '').replace(/^I(?=[A-Z])/, '')).replace(/^i-/, '')

function parseArgs(argv) {
  const options = { _: [] }
  const valued = new Set(['adapter', 'root', 'contracts', 'grep', 'field'])
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { options._.push(argv[i]); continue }
    const name = argv[i].slice(2)
    if (valued.has(name)) {
      if (argv[i + 1] === undefined) throw new Fail(`--${name} needs a value`)
      options[name] = argv[++i]
    } else options[name] = true
  }
  if (options.adapter && !ADAPTERS.includes(options.adapter)) throw new Fail(`unknown adapter "${options.adapter}"; use one of ${ADAPTERS.join(', ')}`)
  return options
}

/** The folder of a file or package, searched in `from` and every folder above it. */
function findUp(from, path) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, path))) return join(dir, path)
    if (dirname(dir) === dir) return null
  }
}

function project(options) {
  const root = resolve(options.root ?? '.')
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

function registry(options, proj) {
  const given = options.contracts ?? process.env.ISPA_ELEMENT_CONTRACTS
  const dir = given ? resolve(given) : proj.npmDir('@ispa-tech/element-contracts')
  const version = [...new Set(Object.values(proj.installed).map((p) => p.version).filter(Boolean))].sort().at(-1)
  const hint = `Install the contracts of the same number as the adapter, outside the project if its files must not change:\n  npm install --prefix <tmp folder> @ispa-tech/element-contracts@${version ?? '<adapter version>'}\nthen pass --contracts <tmp folder>/node_modules/@ispa-tech/element-contracts (or set ISPA_ELEMENT_CONTRACTS).`
  if (!dir || !existsSync(join(dir, 'package.json'))) throw new Fail(`@ispa-tech/element-contracts is not installed${given ? ` at ${dir}` : ''}. ${hint}`)
  const own = json(join(dir, 'package.json')).version
  const index = readJson(join(dir, 'registry/index.json'))
  const manifest = readJson(join(dir, 'registry-manifest.json'))
  const contracts = existsSync(join(dir, 'components')) ? readdirSync(join(dir, 'components')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : []
  const warnings = []
  for (const [adapter, p] of Object.entries(proj.installed))
    if (p.version && p.version !== own) warnings.push(`WARNING: ${adapter} ${p.version} is installed but the contracts are ${own}; install contracts ${p.version}.`)
  if (!index) warnings.push(`WARNING: contracts ${own} has no registry. Use \`contract <component>\` and \`types <component>\`.`)
  return { dir, version: own, index, manifest, contracts, warnings, entry: (name) => index?.components.find((c) => c.name === name) }
}

function adapterOf(options, proj) {
  if (options.adapter) return options.adapter
  const found = Object.keys(proj.installed)
  if (found.length === 1) return found[0]
  throw new Fail(found.length ? `several adapters are installed (${found.join(', ')}); pass --adapter` : 'no adapter is installed here; pass --adapter, or --root <project folder>')
}

function detailOf(reg, name, adapter) {
  const file = reg.entry(name)?.adapters?.[adapter]?.detail
  return file ? readJson(join(reg.dir, 'registry', file)) : null
}

function unknownComponent(reg, name) {
  const near = [...new Set([...reg.contracts, ...(reg.index?.components.map((c) => c.name) ?? [])])].filter((c) => c.includes(name) || name.includes(c))
  return new Fail(`no component "${name}" in ${reg.version}${near.length ? `; close names: ${near.join(', ')}` : ''}. Run \`list --all\`.`)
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
  try {
    const reg = registry(options, proj)
    lines.push(`contracts: ${reg.version} at ${relative(proj.root, reg.dir) || '.'}`)
    lines.push(`registry: ${reg.index ? `${reg.index.components.length} components` : 'none'}; contracts: ${reg.contracts.length} components${reg.manifest?.source?.commit ? `; built from ${reg.manifest.source.commit.slice(0, 8)}` : ''}`)
    lines.push(...reg.warnings)
  } catch (error) {
    if (!(error instanceof Fail)) throw error
    lines.push(`contracts: ${error.message}`)
  }
  return lines.join('\n')
}

function list(options, proj, reg) {
  const adapter = options.adapter ?? (Object.keys(proj.installed).length === 1 ? Object.keys(proj.installed)[0] : null)
  const grep = options.grep?.toLowerCase()
  const match = (name, summary = '') => !grep || `${name} ${summary}`.toLowerCase().includes(grep)
  const listed = (reg.index?.components ?? []).filter((c) => match(c.name, c.summary))
  const lines = [...reg.warnings, `registry ${reg.version}${adapter ? `, adapter ${adapter}` : ''}:`]
  for (const c of listed) {
    const state = adapter ? (c.adapters?.[adapter]?.status ?? 'absent') : Object.entries(c.adapters ?? {}).filter(([, a]) => a.status !== 'unavailable').map(([a]) => a).join(',')
    const summary = c.summary.length > 80 ? `${c.summary.slice(0, 77)}...` : c.summary
    lines.push(`${c.name} [${state}] ${summary}`)
  }
  if (!listed.length) lines.push('(nothing in the registry matches)')
  const rest = reg.contracts.filter((name) => !reg.entry(name) && match(name))
  if (rest.length) lines.push(options.all || grep ? `contract only (no registry entry; see \`contract\`): ${rest.join(' ')}` : `${rest.length} more components have only a contract (--all or --grep shows them).`)
  return lines.join('\n')
}

function typeOf(spec) {
  if (!spec) return ''
  const dflt = spec.default === undefined ? '' : ` = ${JSON.stringify(spec.default)}`
  return `: ${spec.type}${dflt}${spec.values ? ` [${spec.values.join('|')}]` : ''}`
}

function eventName(event, adapter, model) {
  if (adapter === 'vue') return `@${event.split(':').map(kebab).join(':')}`
  if (model === 'dom') return adapter === 'blade' ? `x-on:${event}` : `on("${event}")`
  return event
}

function show(options, proj, reg) {
  const name = componentName(options._[1] ?? '')
  if (!name) throw new Fail('show needs a component name')
  const adapter = adapterOf(options, proj)
  const d = detailOf(reg, name, adapter)
  if (!d) {
    if (!reg.entry(name) && !reg.contracts.includes(name)) throw unknownComponent(reg, name)
    return [...reg.warnings,
      reg.entry(name) ? `${name}: the registry has no ${adapter} entry.` : `${name}: no registry entry in ${reg.version}. The registry does not say whether ${adapter} has it.`,
      reg.contracts.includes(name) ? `contract (Vue API): element-lookup contract ${name}` : '',
      `what ${adapter} really accepts: element-lookup types ${name} --adapter ${adapter}`].filter(Boolean).join('\n')
  }
  if (options.field) return d[options.field] === undefined ? `no field "${options.field}"` : JSON.stringify(d[options.field], null, 1)
  const out = [...reg.warnings, `${name} (${adapter}) ${d.status}, ${reg.version}`]
  if (d.contract?.summary) out.push(d.contract.summary)
  if (d.reason) out.push(`reason: ${d.reason}`)
  const api = d.api ?? {}
  if (d.use) out.push(`use: ${d.use}   package: ${d.package}`)
  if (d.import) out.push(`import: ${d.import}`)
  if (d.styles) out.push(`styles: ${[d.styles].flat().join(' ')}`)
  if (api.available === false || !d.api) {
    out.push(`not available on ${adapter}${api.reason ? `: ${api.reason}` : ''}. Do not write it; use another component or plain markup and say so.`)
    return out.join('\n')
  }
  if (api.unverified) out.push('UNVERIFIED: names come from demo markup or the source, not from types.')
  const spell = adapter === 'blade' || adapter === 'html' ? kebab : (x) => x
  const props = api.props ?? []
  out.push(props.length ? `props:${adapter === 'vue' ? '' : ` (types, defaults and values are the contract's; \`types ${name}\` is exact)`}` : 'props: none listed')
  for (const prop of props) out.push(`  ${spell(prop)}${typeOf(d.contract?.props?.[prop])}`)
  if (api.inherited?.length) out.push(`native attributes of the root: ${api.inherited.map(spell).join(' ')}`)
  if (api.events?.length) out.push(`events: ${api.events.map((e) => eventName(e, adapter, api.event_model)).join(' ')}   (payloads: \`types ${name}\`)`)
  if (api.slots?.length) out.push(`slots: ${api.slots.join(' ')}`)
  if (api.bindable?.length) out.push(`bindable: ${api.bindable.join(' ')}`)
  const missing = Object.entries(api.missing ?? {}).filter(([, v]) => v.length).map(([k, v]) => `${k} ${v.map(k === 'props' ? spell : String).join(' ')}`)
  if (missing.length) out.push(`NO ${adapter} NAME (never write these; the job may have another name here, see \`types ${name}\`): ${missing.join('; ')}`)
  if (d.aliases?.length) out.push(`value aliases: ${d.aliases.map((a) => `${a.prop}=${a.value}->${a.same_as}`).join(' ')}`)
  if (Object.keys(d.unsupported_values ?? {}).length) out.push(`values not drawn: ${JSON.stringify(d.unsupported_values)}`)
  for (const x of d.deprecated ?? []) out.push(`deprecated: ${x.prop}${x.value === undefined ? '' : `=${x.value}`} -> ${x.replacement}`)
  for (const x of d.dependencies ?? []) out.push(`needs: ${x.needs}`)
  if (api.notes?.length) out.push(...api.notes.map((n) => `note: ${n}`))
  if (d.contract?.keyboard?.length) out.push(...d.contract.keyboard.map((k) => `key ${k.keys.join('/')}: ${k.action}`))
  const more = []
  const notes = d.contract?.adapter_notes ?? []
  if (options.notes) out.push(...notes.map((n) => `note: ${n}`))
  else if (notes.length) more.push(`--notes (${notes.length} behavior notes, ${notes.join('').length} characters: read them when you use events, async work or validation)`)
  if (options.example) out.push(`example (${d.example?.file}):`, d.example?.code ?? 'none')
  else if (d.example) more.push('--example (tested code)')
  const extra = Object.keys(d).filter((k) => !KNOWN_FIELDS.has(k))
  if (extra.length) more.push(`--field ${extra.join('|')}`)
  if (more.length) out.push(`more: ${more.join('; ')}`)
  return out.join('\n')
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
  const text = readFileSync(file, 'utf8')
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
  const name = componentName(options._[1] ?? '')
  if (!name) throw new Fail('types needs a component name')
  const adapter = adapterOf(options, proj)
  const installed = proj.installed[adapter]
  if (adapter === 'html') return `html has no types. Use \`show ${name} --adapter html --example\` and the README of @ispa-tech/element-html (tags, attributes and events).`
  if (!installed?.dir) throw new Fail(`${adapter} is not installed in ${proj.root}`)
  if (adapter === 'blade') {
    const file = installed.views && join(installed.views, `${name}.blade.php`)
    if (!file || !existsSync(file)) throw new Fail(`no Blade view "${name}" in ${installed.views}. Blade does not have this component under that name.`)
    const view = bladeProps(file)
    return [file, view?.comment ?? '', `@props([${view?.block ?? ''}\n])`, 'Write props in kebab case on the tag. Other attributes go to the root element as they are.'].join('\n')
  }
  const base = `i-${name}`
  const [folder, suffix] = { vue: ['dist', '.vue.d.ts'], react: ['dist', '.d.ts'], svelte: ['dist', '.svelte.d.ts'], astro: ['src', '.astro'] }[adapter]
  const file = walk(join(installed.dir, folder), `${base}${suffix}`)
  if (!file) throw new Fail(`${installed.name} ${installed.version} has no component file ${base}${suffix}: this adapter does not have "${name}" under that name.`)
  let text = readFileSync(file, 'utf8')
  if (adapter === 'astro') text = text.match(/^---\n([\s\S]*?)\nconst /m)?.[1] ?? text.split('\n---')[0]
  let lines = text.split('\n').filter((l) => !/^\s*(import |\/\/# sourceMapping)/.test(l))
  if (adapter === 'vue') lines = shortenVue(lines)
  const max = options.all ? Infinity : 140
  return [file, ...lines.slice(0, max), lines.length > max ? `... ${lines.length - max} more lines (--all)` : ''].filter(Boolean).join('\n')
}

function contract(options, proj, reg) {
  const name = componentName(options._[1] ?? '')
  const file = join(reg.dir, 'components', `${name}.md`)
  if (!name || !existsSync(file)) throw unknownComponent(reg, name)
  const [, front = '', body = ''] = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  if (options.body) return body.trim()
  // Without the blocks that describe the look and the quality gate.
  const kept = []
  let skip = false
  for (const line of front.split('\n')) {
    if (/^\S/.test(line)) skip = /^(motion|footprint|strings|gate|anatomy):/.test(line)
    if (!skip) kept.push(line)
  }
  return [...reg.warnings, `${file} (Vue names; other adapters differ)`, ...kept, `prose: --body (${body.length} characters)`].join('\n')
}

/** The API of a contract's front matter. Only the three lists that `check` needs. */
function contractApi(reg, name) {
  const file = join(reg.dir, 'components', `${name}.md`)
  if (!existsSync(file)) return null
  const front = readFileSync(file, 'utf8').split('\n---\n')[0]
  const props = {}
  const block = front.match(/\n  props:\n((?: {4}.*\n?)+)/)?.[1] ?? ''
  for (const m of block.matchAll(/^ {4}(\w+): (.*)$/gm)) props[m[1]] = { values: m[2].match(/values: \[([^\]]*)\]/)?.[1].split(',').map((v) => v.trim().replace(/^'|'$/g, '')), deprecated_alias: m[2].match(/deprecated_alias: (\w+)/)?.[1] }
  const listOf = (key) => front.match(new RegExp(`\\n  ${key}: \\[([^\\]]*)\\]`))?.[1].split(',').map((v) => v.trim().replace(/^'|'$/g, '')).filter(Boolean) ?? []
  return { props, events: listOf('events'), slots: listOf('slots') }
}

/** What `check` knows of one component on one adapter, or null when nothing can be said. */
function knowledge(reg, proj, name, adapter) {
  const d = detailOf(reg, name, adapter)
  if (d?.api && d.api.available !== false && !(adapter === 'html')) {
    return { d, props: d.api.props ?? [], events: d.api.events ?? [], slots: d.api.slots ?? [], inherited: d.api.inherited ?? [], missing: d.api.missing ?? {},
      values: d.contract?.props ?? {}, aliases: d.aliases ?? [], unsupported: d.unsupported_values ?? {}, source: 'registry' }
  }
  if (d?.api?.available === false) return { unavailable: d.api.reason ?? d.status }
  const c = contractApi(reg, name)
  if (adapter === 'vue' && c) return { props: Object.keys(c.props), events: c.events, slots: c.slots, inherited: [], missing: {}, values: c.props, aliases: [], unsupported: {}, source: 'contract' }
  const views = proj.installed.blade?.views
  if (adapter === 'blade' && views && existsSync(join(views, `${name}.blade.php`))) {
    const view = bladeProps(join(views, `${name}.blade.php`))
    if (view) return { props: view.names, events: null, slots: null, inherited: [], missing: {}, values: c?.props ?? {}, aliases: [], unsupported: {}, source: 'view' }
  }
  return null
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

/** Opening and closing tags of markup or JSX, with their attributes. */
function* tags(text) {
  const open = /<(\/?)([A-Za-z][\w.:-]*)/g
  let match
  while ((match = open.exec(text))) {
    const [, closing, tag] = match
    let i = open.lastIndex
    // `useState<Order>` and `a<b` are not tags.
    if (!closing && /[\w$)\]]/.test(text[match.index - 1] ?? '') && !/^x-|^i-/.test(tag)) continue
    const line = text.slice(0, match.index).split('\n').length
    if (closing) { yield { closing: true, tag, line, attrs: [] }; continue }
    const attrs = []
    let selfClosing = false
    while (i < text.length) {
      while (/\s/.test(text[i] ?? '')) i++
      if (text[i] === '>') { i++; break }
      if (text[i] === '/' && text[i + 1] === '>') { selfClosing = true; i += 2; break }
      if (text[i] === '{' || text[i] === '(') { i = skip(text, i); continue }
      const name = text.slice(i).match(/^[^\s=/>{}()'"]+/)?.[0]
      if (!name) { i++; continue }
      i += name.length
      let value = null
      let literal = false
      const eq = text.slice(i).match(/^\s*=\s*/)?.[0]
      if (eq) {
        i += eq.length
        if (text[i] === '"' || text[i] === "'") { const end = skip(text, i); value = text.slice(i + 1, end - 1); literal = !value.includes('{{'); i = end }
        else if (text[i] === '{') i = skip(text, i)
        else { value = text.slice(i).match(/^[^\s>]*/)[0]; literal = true; i += value.length }
      }
      attrs.push({ name, value, literal, line: text.slice(0, i).split('\n').length })
    }
    open.lastIndex = i
    yield { tag, attrs, selfClosing, line }
  }
}

function exportsOf(dir, adapter) {
  const entry = join(dir, adapter === 'astro' ? 'src/index.ts' : 'dist/index.d.ts')
  if (!existsSync(entry)) return null
  const names = new Set()
  const text = readFileSync(entry, 'utf8')
  for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g))
    for (const part of m[1].split(',')) { const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/).at(-1); if (name) names.add(name) }
  for (const m of text.matchAll(/export\s+(?:declare\s+)?(?:default\s+)?(?:const|function|class|interface|type)\s+(\w+)/g)) names.add(m[1])
  return /export \* from/.test(text) ? null : names
}

const adapterOfFile = (file) => file.endsWith('.blade.php') ? 'blade' : ({ vue: 'vue', tsx: 'react', jsx: 'react', svelte: 'svelte', astro: 'astro', html: 'html' })[file.split('.').pop()] ?? null

function checkFile(file, adapter, proj, reg) {
  const found = []
  const report = (line, level, text) => found.push({ level, text: `${file}:${line} ${level} ${text}` })
  // Comments are blanked, not removed, so that line numbers stay.
  const text = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->|\{\{--[\s\S]*?--\}\}|\/\*[\s\S]*?\*\/|^[ \t]*\/\/.*$/gm, (c) => c.replace(/[^\n]/g, ' '))
  const imported = new Set()
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@ispa-tech\/element-(vue|react|svelte|astro)['"]/g)) {
    const line = text.slice(0, m.index).split('\n').length
    const names = proj.installed[m[2]] && exportsOf(proj.installed[m[2]].dir, m[2])
    for (const part of m[1].split(',')) {
      const [name, local = name] = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)
      if (!name) continue
      imported.add(local)
      if (names && !names.has(name)) report(line, 'ERROR', `@ispa-tech/element-${m[2]} ${proj.installed[m[2]].version} does not export "${name}"`)
    }
  }
  if (adapter === 'html') return checkHtml(text, proj, report, found)
  const stack = []
  const skipped = new Set()
  let checked = 0
  for (const { tag, attrs, closing, selfClosing, line } of tags(text)) {
    if (closing) { const at = stack.map((s) => s.tag).lastIndexOf(tag); if (at >= 0) stack.length = at; continue }
    let name = null
    if (adapter === 'blade') name = tag.startsWith('x-ispa::') ? tag.slice(8) : null
    else if (adapter === 'vue' ? /^I[A-Z]|^i-/.test(tag) : imported.has(tag)) name = componentName(tag)
    const parent = stack.at(-1)?.known
    const slot = adapter === 'vue' && tag === 'template' ? attrs.map((a) => a.name.match(/^(?:#|v-slot:)([\w-]+)/)?.[1]).find(Boolean)
      : adapter === 'blade' && /^x-slot(:|$)/.test(tag) ? (tag.split(':')[1] ?? attrs.find((a) => a.name === 'name')?.value) : null
    if (slot && parent?.slots && !parent.slots.includes(slot) && !parent.slots.map(kebab).includes(slot))
      report(line, 'ERROR', `<${parent.tag}> has no slot "${slot}"; slots: ${parent.slots.join(' ') || 'none'}`)
    let known = null
    if (name) {
      const sub = name.includes('.') ? null : knowledge(reg, proj, name, adapter)
      if (sub?.unavailable) report(line, 'ERROR', `<${tag}> is not available on ${adapter}: ${sub.unavailable}`)
      else if (sub) { known = { ...sub, tag }; checked++ }
      else if (!reg.contracts.includes(name) && !reg.entry(name)) {
        const view = adapter === 'blade' && proj.installed.blade?.views && existsSync(join(proj.installed.blade.views, `${name.replaceAll('.', '/')}.blade.php`))
        if (!view) report(line, adapter === 'blade' && !proj.installed.blade?.views ? 'WARN' : 'ERROR', `<${tag}> is not a component of ${reg.version}`)
      } else skipped.add(`<${tag}> (no registry entry for ${adapter}${adapter === 'blade' ? ' and no view in vendor; run composer install' : '; rely on the type check'})`)
    }
    if (known) for (const attr of attrs) checkAttribute(attr, known, adapter, report)
    if (!selfClosing && !VOID.has(tag.toLowerCase())) stack.push({ tag, known })
  }
  return { found, checked, skipped: [...skipped] }
}

function checkAttribute({ name: raw, value, literal, line }, known, adapter, report) {
  const { tag, props, events, slots, inherited, missing, values, aliases, unsupported } = known
  const vue = adapter === 'vue'
  const blade = adapter === 'blade'
  const dom = vue || blade
  let name = raw
  let bound = false
  if (dom) {
    if (blade) {
      const custom = raw.match(/^(?:x-on:|@)(ispa-[\w-]+)/)?.[1]
      if (custom && events && !events.includes(custom)) report(line, 'ERROR', `<${tag}> sends no "${custom}" event; events: ${events.join(' ') || 'none'}`)
      if (/^(x-|wire:|@|::|\$|\{)/.test(raw) || raw.startsWith('data-') || raw.startsWith('aria-')) return
    }
    if (vue) {
      const model = raw.match(/^v-model(?::([\w-]+))?/)
      if (model) {
        const prop = camel(model[1] ?? 'model-value')
        if (!props.includes(prop)) report(line, 'ERROR', `<${tag}> has no prop "${prop}", so v-model${model[1] ? `:${model[1]}` : ''} does nothing`)
        return
      }
      const on = raw.match(/^(?:@|v-on:)([\w:-]+)/)
      if (on) {
        const event = on[1].split(':').map(camel).join(':')
        if (!events.includes(event) && !DOM_EVENTS.has(event.toLowerCase())) report(line, 'ERROR', `<${tag}> emits no "${event}"; events: ${events.join(' ') || 'none'}`)
        return
      }
      if (/^(v-|#|\[)/.test(raw)) return
    }
    if (raw.startsWith(':') || raw.startsWith('v-bind:')) { name = raw.replace(/^v-bind:|^:/, '').split('.')[0]; bound = true }
    if (name.startsWith('data-') || name.startsWith('aria-')) name = name === 'aria-label' && props.includes('ariaLabel') ? 'ariaLabel' : name
    name = name.startsWith('data-') || (name.startsWith('aria-') && name !== 'ariaLabel') ? null : camel(name)
    if (name === null) return
  } else if (/^(data-|aria-|bind:|on:|use:|transition:|client:|set:|class:|style:|\.\.\.)/.test(name)) {
    if (!name.startsWith('bind:')) return
    name = name.slice(5)
    if (name === 'this') return
  }
  if (tag.match(/^(x-ispa::|i-|I)[Bb]utton$/) && name === 'type' && literal && !['button', 'submit', 'reset'].includes(value)) {
    report(line, 'ERROR', `<${tag}> type="${value}": type is not the look; use variant`)
    return
  }
  const renamed = Object.entries(values ?? {}).find(([, spec]) => spec.deprecated_alias === name)?.[0]
  if (renamed) report(line, 'WARN', `<${tag}> "${raw}" is deprecated; use ${renamed}`)
  const isProp = props.includes(name)
  const isEvent = !dom && events?.includes(name)
  const isSlot = !dom && slots?.includes(name)
  if (!isProp && !isEvent && !isSlot) {
    const absent = [...(missing.props ?? []), ...(missing.events ?? []), ...(missing.slots ?? [])]
    const handler = !dom && /^on[A-Za-z]/.test(name)
    if (absent.includes(name) || (!dom && absent.includes(name.replace(/^on([A-Z])/, (_, c) => c.toLowerCase())))) report(line, 'ERROR', `<${tag}> "${raw}" is a contract (Vue) name that the ${adapter} package does not use; find its own name with \`types\``)
    else if (handler) { if (!DOM_EVENTS.has(name.slice(2).toLowerCase())) report(line, 'WARN', `<${tag}> "${raw}" is not a listed event (${events?.join(' ') || 'none'}); confirm with \`types\``) }
    else if (!NATIVE.has(name.toLowerCase()) && !inherited.includes(name)) report(line, dom ? 'ERROR' : 'WARN', `<${tag}> has no prop "${raw}"${dom ? ' (it would only be written to the root element)' : '; confirm with `types`'}`)
    return
  }
  const allowed = values?.[name]?.values
  if (literal && !bound && allowed && value !== '' && !allowed.map(String).includes(value) && !aliases.some((a) => a.prop === name && a.value === value))
    report(line, 'ERROR', `<${tag}> ${name}="${value}" is not one of ${allowed.join(', ')}`)
  if (literal && !bound && unsupported[name]?.includes?.(value)) report(line, 'ERROR', `<${tag}> ${name}="${value}" is not drawn by the ${adapter} package`)
}

/** Plain HTML has no types. The class names are in the shipped CSS, the tags in the package README. Attributes are not read. */
function checkHtml(text, proj, report, found) {
  const html = proj.installed.html?.dir
  const css = proj.npmDir('@ispa-tech/element-css')
  const sheets = [html && join(html, 'dist/element.css'), ...(css && existsSync(join(css, 'dist')) ? readdirSync(join(css, 'dist')).filter((f) => f.endsWith('.css')).map((f) => join(css, 'dist', f)) : [])]
  const classes = new Set(sheets.filter((f) => f && existsSync(f)).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\.(ispa-[\w-]+)/g)].map((m) => m[1])))
  const readme = html && existsSync(join(html, 'README.md')) ? readFileSync(join(html, 'README.md'), 'utf8') : ''
  const known = new Set([...readme.matchAll(/<(ispa-[a-z-]+)/g)].map((m) => m[1]))
  if (!classes.size) return { found, checked: 0, skipped: ['ispa- classes and tags (neither element-html nor element-css is installed with its dist folder)'] }
  let checked = 0
  for (const { tag, attrs, closing, line } of tags(text)) {
    if (closing) continue
    if (tag.startsWith('ispa-')) {
      checked++
      if (known.size && !known.has(tag)) report(line, 'WARN', `<${tag}> is not a tag that the element-html README names`)
    }
    for (const attr of attrs.filter((a) => a.name === 'class' && a.value))
      for (const name of attr.value.split(/\s+/).filter((n) => /^ispa-[\w-]+$/.test(n))) {
        checked++
        if (classes.has(name)) continue
        // A default choice can have a modifier class without a rule of its own, so only a warning there.
        const modifier = name.includes('--') && classes.has(name.split('--')[0])
        report(attr.line, modifier ? 'WARN' : 'ERROR', `class "${name}" has no style in the installed version${modifier ? ' (a typo, or a default choice; compare with `show <component> --example`)' : ''}`)
      }
  }
  return { found, checked, skipped: ['attributes of the tags and ispa: events (compare with `show <component> --example` and the README)'] }
}

function check(options, proj, reg) {
  const files = options._.slice(1)
  if (!files.length) throw new Fail('check needs at least one file')
  const out = [...reg.warnings]
  let errors = 0
  for (const given of files) {
    const file = resolve(options.root ?? '.', given)
    if (!existsSync(file)) throw new Fail(`no file ${file}`)
    const adapter = options.adapter ?? adapterOfFile(file)
    if (!adapter) { out.push(`${given}: not checked (unknown kind of file; pass --adapter)`); continue }
    const result = checkFile(file, adapter, proj, reg)
    errors += result.found.filter((f) => f.level === 'ERROR').length
    out.push(...result.found.map((f) => f.text.replace(file, given)))
    out.push(`${given}: ${result.checked} ${adapter === 'html' ? 'tags and classes' : 'component tags'} checked (${adapter}), ${result.found.length} findings`)
    if (result.skipped.length) out.push(`  not checked: ${result.skipped.join('; ')}`)
  }
  out.push('This reads names only. It does not replace the type check, the build or a test in a browser.')
  return { text: out.join('\n'), code: errors ? 1 : 0 }
}

export function run(argv) {
  const options = parseArgs(argv)
  const command = options._[0]
  if (!command || options.help) return { text: HELP, code: 0 }
  const commands = { list, show, types, contract, check }
  if (command !== 'adapters' && !commands[command]) throw new Fail(`unknown command "${command}"\n${HELP}`)
  const proj = project(options)
  if (command === 'adapters') return { text: showAdapters(options, proj), code: 0 }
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
