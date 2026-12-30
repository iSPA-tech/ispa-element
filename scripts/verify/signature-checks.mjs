// What the names of an entry mean, checked without the generator: the packed components are loaded and asked, or rendered, and the types are
// compared by the compiler (signature-types.mjs). Nothing here imports packages/contracts/src or reads a source as it does.
//
//   collectSignatures(folder, details)      the evidence
//   verifySignatures(details, evidence)     { failures, checks }: checks['<adapter>/<component>'][<check>] = { by, left? }
//
// `left` names what could not be compared. A check without it holds for every name of its part; a part that nothing compared has no check.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import ts from 'typescript'
import { compareTypes, frontmatter, TYPED, typeTools } from './signature-types.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const pascal = (id) => id.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')

export const SIGNATURE_METHODS = {
  types: 'The text of the entry was compiled beside the packed package, and the compiler calls it the same type as the declared one.',
  runtime: 'The packed component was loaded, and its own options say the same, both ways.',
  render: 'The packed component was rendered: leaving the prop out gives the same markup as the stated default, and another value gives other markup. A default that the shipped code gives a prop where it takes its props apart, and that the entry leaves out, is reported.',
  code: 'The shipped code gives the prop this default where it takes its props apart, both ways. The component was not rendered.',
  php: 'PHP evaluated the `@props` of the view, and the names and the values are the same, both ways.',
  script: 'The packed script was run in a page without a browser, and the element has these members and no other, apart from the hooks of a custom element.',
  stylesheet: 'The packed stylesheet has the class of the component.',
}

/** What each check stands for. The generator makes the same hash of its own facts, so a changed fact has no check until it was checked again. */
const pick = (record, key) => Object.entries(record ?? {}).flatMap(([name, one]) => (one[key] === undefined ? [] : [[name, one[key]]]))
export const SIGNATURE_FACTS = {
  props: ({ api }) => api.props,
  prop_types: ({ signatures: s }) => [pick(s.props, 'type'), s.types ?? {}],
  required: ({ signatures: s }) => pick(s.props, 'required'),
  defaults: ({ signatures: s }) => pick(s.props, 'default'),
  models: ({ signatures: s }) => s.models ?? [],
  event_signatures: ({ signatures: s }) => [pick(s.events, 'type'), pick(s.events, 'calls'), s.types ?? {}],
  slot_signatures: ({ signatures: s }) => [pick(s.slots, 'type'), pick(s.slots, 'props'), pick(s.slots, 'spread'), s.types ?? {}],
  exposed: ({ signatures: s }) => [s.exposed ?? {}, s.types ?? {}],
  importable: ({ signatures: s }) => s.importable ?? {},
  deprecated: ({ signatures: s }) => pick(s.props, 'deprecated'),
  stylesheet: (one) => one.styles ?? null,
}
export const factHash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8)

/** Props without which a component shows nothing or fails; the rest is left to its defaults. */
const BASE = {
  'attention-strip': { items: [{ key: 'a', title: 'A', label: 'A', value: 1 }] }, 'avatar-group': { items: [{ name: 'An Binh' }, { name: 'Chi' }] }, breadcrumb: { items: [{ title: 'A', href: '/' }, { title: 'B' }] },
  'checkbox-group': { options: ['a', 'b'] }, 'chip-group': { options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }, collapse: { items: [{ key: 'a', label: 'A', header: 'A', children: 'x' }] },
  count: { value: 12345.678 }, countdown: { value: 4102444800000 }, descriptions: { items: [{ key: 'a', label: 'A', children: 'x', value: 'x' }] }, lightbox: { items: [{ src: '/a.png', alt: 'A' }], images: [{ src: '/a.png', alt: 'A' }] },
  pagination: { total: 200 }, 'qr-code': { value: 'https://example.com' }, 'radio-group': { options: ['a', 'b'] }, 'rating-summary': { average: 4, count: 10, counts: [1, 1, 1, 3, 4] }, segmented: { options: ['a', 'b'] },
  select: { options: [{ value: 'a', label: 'A' }] }, 'stat-strip': { items: [{ label: 'A', value: 12 }] }, 'stat-tile': { label: 'A', value: 1234 }, statistic: { title: 'A', value: 1234.5 }, steps: { items: [{ title: 'A' }, { title: 'B' }] },
  table: { columns: [{ key: 'a', title: 'A', dataIndex: 'a' }], dataSource: [{ key: 1, a: 'x' }] }, tabs: { items: [{ key: 'a', label: 'A', children: 'x' }, { key: 'b', label: 'B', children: 'y' }] },
  timeline: { items: [{ children: 'A' }] }, tree: { treeData: [{ key: 'a', title: 'A', children: [{ key: 'b', title: 'B' }] }], items: [{ key: 'a', title: 'A' }] }, 'usage-meter': { used: 3, total: 10, value: 3, max: 10, segments: [{ value: 3, label: 'A' }] },
}

/** What a custom element has for the browser and for its own base class, and not for a page. */
const HOOKS = new Set(['constructor', 'connectedCallback', 'disconnectedCallback', 'attributeChangedCallback', 'start'])

/** The function in `forwardRef(function (props, ref) {})`. */
function firstFunction(node) {
  let found = null
  const visit = (one) => {
    if (!found && (ts.isFunctionExpression(one) || ts.isArrowFunction(one))) found = one
    else if (!found) one.forEachChild(visit)
  }
  visit(node)
  return found
}

/** The defaults that shipped code writes where a component takes its props apart, as `prop: text`; null where it does not do so in one place. */
function statedIn(adapter, name, modules) {
  const title = `I${pascal(name)}`
  const file = { react: `element-react/dist/components/i-${name}.js`, svelte: `element-svelte/dist/components/i-${name}.svelte`, astro: `element-astro/src/components/i-${name}.astro` }[adapter]
  let at = path.join(modules, file)
  // Two components can share a file.
  if (adapter === 'react') at = [at, ...globSync('element-react/dist/components/*.js', { cwd: modules }).map((one) => path.join(modules, one))].find((one) => existsSync(one) && new RegExp(`as ${title}\\b`).test(readFileSync(one, 'utf8')))
  if (!at || !existsSync(at)) return null
  const code = adapter === 'astro' ? frontmatter(at) : adapter === 'svelte' ? [...readFileSync(at, 'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((one) => one[1]).join('\n') : readFileSync(at, 'utf8')
  const found = []
  // The bundler gives the function a short name and exports it as the component.
  const local = code.match(new RegExp(`([\\w$]+) as ${title}\\b`))?.[1]
  const visit = (node) => {
    if (adapter === 'react') {
      const own = ts.isFunctionDeclaration(node) && node.name?.text === local ? node : ts.isVariableDeclaration(node) && node.name.getText() === local && node.initializer ? firstFunction(node.initializer) : null
      if (own?.parameters[0] && ts.isObjectBindingPattern(own.parameters[0].name)) found.push(own.parameters[0].name)
    } else if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer?.getText() === (adapter === 'astro' ? 'Astro.props' : '$props()')) found.push(node.name)
    node.forEachChild(visit)
  }
  visit(ts.createSourceFile('code.ts', code, ts.ScriptTarget.ESNext, true))
  if (found.length !== 1) return null
  const out = { taken: new Set(), defaults: {} }
  for (const one of found[0].elements) {
    if (one.dotDotDotToken) continue
    const prop = (one.propertyName ?? one.name).getText().replace(/^['"]|['"]$/g, '')
    out.taken.add(prop)
    let value = one.initializer
    if (value && adapter === 'svelte' && ts.isCallExpression(value) && value.expression.getText() === '$bindable') value = value.arguments[0]
    if (value) out.defaults[prop] = value.getText()
  }
  return out
}

/** What is wrong between the stated defaults and those of an entry: a text that is a value is compared as one. */
function againstCode(one, stated) {
  const wrong = []
  const left = []
  const props = one.signatures.props ?? {}
  for (const prop of one.api.props) {
    // A prop that takes content is a slot of the entry, which states no default.
    if (one.api.slots.includes(prop) && !props[prop]) continue
    const [said, real] = [props[prop]?.default, stated.defaults[prop]]
    if (real === undefined && said === undefined) continue
    if (real === undefined) left.push(prop)
    else if (said === undefined) wrong.push(`${prop} has the default ${real} that the entry does not have`)
    else {
      const [a, b] = [valueOf(said), valueOf(real)]
      if (!a || !b || typeof b.value === 'function') left.push(prop)
      else if (!isDeepStrictEqual(a.value, b.value)) wrong.push(`${prop} is ${real}, the entry says ${said}`)
    }
  }
  return { wrong, left }
}

/** The members that a script gives each element of plain HTML. */
function elements(modules) {
  const { JSDOM } = createRequire(path.join(root, 'packages/html/package.json'))('jsdom')
  const { window } = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true })
  window.eval(readFileSync(path.join(modules, 'element-html/dist/element.iife.js'), 'utf8'))
  const members = (tag) => {
    const made = window.customElements.get(tag)
    if (!made) return null
    const names = new Set(Object.getOwnPropertyNames(window.document.createElement(tag)))
    for (let one = made.prototype; one && one !== window.HTMLElement.prototype; one = Object.getPrototypeOf(one)) for (const name of Object.getOwnPropertyNames(one)) names.add(name)
    return names
  }
  return { members, close: () => window.close() }
}

export async function collectSignatures(folder, details) {
  const modules = path.join(folder, 'node_modules/@ispa-tech')
  const load = (file) => import(pathToFileURL(file).href)
  const vue = await load(path.join(modules, 'element-vue/dist/index.js'))

  const react = await load(path.join(modules, 'element-react/dist/index.js'))
  const from = createRequire(path.join(modules, 'element-react/package.json'))
  const [{ createElement }, { renderToStaticMarkup }] = [from('react'), from('react-dom/server')]

  const svelteRequire = createRequire(path.join(root, 'packages/svelte/package.json'))
  const { createServer } = await load(svelteRequire.resolve('vite'))
  const { svelte: plugin } = await load(path.join(path.dirname(svelteRequire.resolve('@sveltejs/vite-plugin-svelte')), 'index.js'))
  const server = await createServer({ configFile: false, root: folder, logLevel: 'silent', appType: 'custom', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, hmr: false, ws: false }, plugins: [plugin({ configFile: false })], ssr: { noExternal: [/^@ispa-tech\//] } })
  const svelte = await server.ssrLoadModule('@ispa-tech/element-svelte')
  const { render } = await server.ssrLoadModule('svelte/server')

  // A component that is asked for a wrong value may say so: that is not of interest here.
  const quiet = (work) => {
    const [warn, error] = [console.warn, console.error]
    console.warn = console.error = () => {}
    try {
      return work()
    } catch {
      return null
    } finally {
      Object.assign(console, { warn, error })
    }
  }
  const php = JSON.parse(execFileSync('php', [path.join(import.meta.dirname, 'blade-props.php')], { cwd: root, encoding: 'utf8', timeout: 60_000, input: phpInput(details) }))
  const page = elements(modules)
  const tags = new Set(Object.entries(details).flatMap(([where, one]) => (where.startsWith('html/') && one.source?.tag ? [one.source.tag] : [])))
  const members = Object.fromEntries([...tags].map((tag) => [tag, page.members(tag)]))
  page.close()
  return {
    tools: typeTools(folder),
    stated: (adapter, name) => statedIn(adapter, name, modules),
    vue: (name) => vue[`I${pascal(name)}`],
    /** The deprecated props of a Vue component, from its packed declarations: the type of its props is computed and has lost the comments. */
    markedInVue: (name) => {
      const out = {}
      const visit = (node) => {
        const tag = ts.isPropertySignature(node) && ts.getJSDocDeprecatedTag(node)
        if (tag) out[node.name.getText().replace(/^['"]|['"]$/g, '')] = ts.getTextOfJSDocComment(tag.comment) ?? ''
        node.forEachChild(visit)
      }
      const file = path.join(modules, `element-vue/dist/components/i-${name}.vue.d.ts`)
      if (existsSync(file)) visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true))
      return out
    },
    /** The markup of a component with these props, or null where it cannot be rendered on its own. */
    markup: {
      react: (name, props) => quiet(() => renderToStaticMarkup(createElement(react[`I${pascal(name)}`], props))),
      svelte: (name, props) => quiet(() => render(svelte[`I${pascal(name)}`], { props }).body),
    },
    php: (entries) => JSON.parse(execFileSync('php', [path.join(import.meta.dirname, 'blade-props.php')], { cwd: root, encoding: 'utf8', timeout: 60_000, input: phpInput(entries) })),
    phpOf: new Map(Object.entries(php).map(([where, one]) => [details[where], one])),
    members,
    sheet: (name) => {
      const file = path.join(modules, `element-css/dist/${name}.css`)
      return existsSync(file) ? readFileSync(file, 'utf8') : null
    },
    close: () => server.close(),
  }
}

const phpInput = (details) => JSON.stringify(Object.fromEntries(Object.entries(details).filter(([where, one]) => where.startsWith('blade/') && one.status !== 'missing').map(([where, one]) => [where, { file: one.source.file, props: Object.fromEntries(one.api.props.map((name) => [name, one.signatures.props?.[name]?.default ?? null])) }])))

/** The value of a text, or null where it is more than a value: a name of the file, a call. */
function valueOf(text) {
  try {
    return { value: new Function(`'use strict'; return (${text})`)() }
  } catch {
    return null
  }
}

/** Other values to try, so that a default that shows nowhere is not called checked. */
const others = (type = '', spec) => [true, false, 0, 1, 7, 'zz', 'left', 'large', ['a'], ...[...type.matchAll(/'([^']+)'/g)].map((one) => one[1]), ...(spec?.values ?? [])]

/** true, false, or null where the default does not show in the markup. */
function shows(markup, name, prop, value, type, spec) {
  const base = { ...BASE[name] }
  delete base[prop]
  const without = markup(name, base)
  const stated = markup(name, { ...base, [prop]: value })
  if (without === null || stated === null) return null
  const moved = others(type, spec).some((other) => !isDeepStrictEqual(other, value) && ![null, stated].includes(markup(name, { ...base, [prop]: other })))
  if (without !== stated) return false
  return moved ? true : null
}

const both = (said, real) => {
  const [a, b] = [new Set(said), new Set(real)]
  return [...a].filter((one) => !b.has(one)).map((one) => `${one} is not there`).concat([...b].filter((one) => !a.has(one)).map((one) => `${one} is not in the entry`))
}

export function verifySignatures(details, evidence) {
  const failures = []
  const checks = {}
  const present = Object.entries(details).filter(([, one]) => one.status !== 'missing')
  const types = compareTypes(details, evidence.tools)
  const put = (where, check, by, wrong, left = []) => {
    if (wrong.length) failures.push(...wrong.map((one) => `${where} ${check}: ${one}`))
    else (checks[where] ??= {})[check] = { by, ...(left.length && { left: [...left].sort() }) }
  }
  const missing = present.filter(([where, one]) => where.startsWith('blade/') && !evidence.phpOf.has(one))
  const php = missing.length ? evidence.php(Object.fromEntries(missing)) : {}

  for (const [where, one] of present) {
    const [adapter, name] = where.split('/')
    const { signatures } = one
    const props = signatures.props ?? {}
    const defaults = Object.entries(props).filter(([, prop]) => prop.default !== undefined)

    if (TYPED.includes(adapter)) {
      const real = types[where]
      // The texts of types. A part of which nothing could be compared gets no check.
      const texts = (check, all) => {
        const facts = all.map((key) => [key, real.facts[`${check}.${key}`] ?? null])
        const wrong = facts.filter(([, fact]) => fact === false).map(([key]) => `${key}: ${real.shown[`${check}.${key}`]}`)
        const left = facts.filter(([, fact]) => fact === null).map(([key]) => key)
        if (wrong.length || left.length < all.length) put(where, check, 'types', wrong, left)
      }
      texts('prop_types', Object.keys(props))
      if (adapter !== 'astro') texts('event_signatures', Object.keys(signatures.events ?? {}))
      if (adapter !== 'astro') texts('exposed', Object.keys(signatures.exposed ?? {}))
      if (adapter === 'astro') {
        // The names: what the package declares, and of the native attributes those that the component takes itself.
        const taken = evidence.stated(adapter, name)?.taken ?? new Set()
        const lacking = [...real.own].filter((prop) => !one.api.props.includes(prop)).map((prop) => `${prop} is not in the entry`)
        put(where, 'props', 'types', [...one.api.props.filter((prop) => !real.own.has(prop) && !(real.names.has(prop) && taken.has(prop))).map((prop) => `${prop} is not there`), ...lacking])
      } else if (adapter !== 'vue') texts('slot_signatures', Object.keys(signatures.slots ?? {}))
      else if (Object.keys(signatures.slots ?? {}).length) {
        const wrong = []
        const left = []
        for (const [slot, { props: said = [], spread }] of Object.entries(signatures.slots)) {
          const given = real.slots?.[slot]
          if (!given || spread) left.push(slot)
          else wrong.push(...both(said, given).map((text) => `${slot}: ${text}`))
        }
        if (wrong.length || left.length < Object.keys(signatures.slots).length) put(where, 'slot_signatures', 'types', wrong, left)
      }

      const importable = Object.entries(signatures.importable ?? {})
      if (importable.length)
        put(where, 'importable', 'types', importable.flatMap(([type, given]) => (given !== 'unknown' && given !== real.exports.has(type) ? [`${type} is ${real.exports.has(type) ? '' : 'not '}exported`] : real.facts[`importable.${type}`] === false ? [`${type}: ${real.shown[`importable.${type}`]}`] : [])), importable.filter(([, given]) => given === 'unknown').map(([type]) => type))

      const slots = new Set(one.api.slots)
      const required = Object.entries(props).filter(([, prop]) => prop.required).map(([prop]) => prop)
      put(where, 'required', 'types', both(required, real.required.filter((prop) => !slots.has(prop) && !one.api.events.includes(prop))))
      const old = pick(props, 'deprecated')
      // The framework marks native attributes too (`onKeyPress`): those are none of the component.
      const marked = Object.entries(adapter === 'vue' ? evidence.markedInVue(name) : real.deprecated).filter(([prop]) => one.api.props.includes(prop))
      if (old.length || marked.length) put(where, 'deprecated', 'types', both(old.map(([prop, text]) => `${prop} (${text})`), marked.map(([prop, text]) => `${prop} (${text.replace(/\s+/g, ' ').trim()})`)))
      const models = signatures.models ?? []
      if (adapter === 'svelte') put(where, 'models', 'types', both(models.map((model) => `${model.prop}/${model.bind}`), real.bindings.map((prop) => `${prop}/bind:${prop}`)))
      if (adapter === 'react') {
        // `defaultValue` beside `value`; an own prop such as `defaultExpandAll`, with no `expandAll` beside it, is none.
        const pairs = one.api.props.filter((prop) => /^default[A-Z]/.test(prop)).map((prop) => [prop[7].toLowerCase() + prop.slice(8), prop])
        const found = pairs.filter((pair) => pair.every((prop) => real.names.has(prop))).map((pair) => pair.join('/'))
        if (models.length || found.length) put(where, 'models', 'types', both(models.map((model) => `${model.prop}/${model.uncontrolled}`), found))
      }
    }

    if (adapter === 'vue') {
      const { props: options = {}, emits = [] } = evidence.vue(name)
      const wrong = []
      const left = []
      for (const [prop, option] of Object.entries(options)) {
        if (!one.api.props.includes(prop)) continue // The names are compared apart, and one marked `@internal` is not in the entry.
        const has = option !== null && typeof option === 'object' && !Array.isArray(option) && 'default' in option
        const text = props[prop]?.default
        if (has !== (text !== undefined)) wrong.push(`${prop} ${has ? 'has a default that the entry does not have' : 'has no default'}`)
        if (!has || text === undefined) continue
        const said = valueOf(text)
        const isFunction = [option.type].flat().includes(Function)
        const real = typeof option.default === 'function' && !isFunction ? option.default({}) : option.default
        if (!said || typeof real === 'function') left.push(prop)
        else if (!isDeepStrictEqual(said.value, real)) wrong.push(`${prop} is ${JSON.stringify(real)}, the entry says ${text}`)
      }
      if (defaults.length || wrong.length) if (wrong.length || left.length < defaults.length) put(where, 'defaults', 'runtime', wrong, left)
      const events = Array.isArray(emits) ? emits : Object.keys(emits)
      put(where, 'models', 'runtime', both((signatures.models ?? []).map((model) => `${model.prop}/${model.event}/${model.bind}`), events.filter((event) => event.startsWith('update:') && event.slice(7) in options).map((event) => `${event.slice(7)}/${event}/v-model${event === 'update:modelValue' ? '' : `:${event.slice(7)}`}`)))
    }

    const stated = ['react', 'svelte', 'astro'].includes(adapter) ? evidence.stated(adapter, name) : null
    if (adapter === 'astro' && stated) {
      const { wrong, left } = againstCode(one, stated)
      if (wrong.length || left.length < defaults.length) put(where, 'defaults', 'code', wrong, left)
    }
    if (stated && !defaults.length && adapter !== 'astro') failures.push(...againstCode(one, stated).wrong.map((text) => `${where} defaults: ${text}`))
    if ((adapter === 'react' || adapter === 'svelte') && defaults.length) {
      const wrong = stated ? againstCode(one, stated).wrong : []
      const left = []
      for (const [prop, { default: text, type }] of defaults) {
        const said = valueOf(text)
        const fits = said && shows(evidence.markup[adapter], name, prop, said.value, type, one.contract.props[prop])
        if (fits === false) wrong.push(`${prop}: without it the markup is not that of ${text}`)
        else if (!fits) left.push(prop)
      }
      if (wrong.length || left.length < defaults.length) put(where, 'defaults', 'render', wrong, left)
    }

    if (adapter === 'blade') {
      const { names, equal } = evidence.phpOf.get(one) ?? php[where]
      put(where, 'props', 'php', both(one.api.props, names))
      if (defaults.length) put(where, 'defaults', 'php', Object.entries(equal).filter(([, same]) => same === false).map(([prop]) => `${prop} is not ${props[prop]?.default ?? 'without a default'}`), Object.entries(equal).filter(([, same]) => same === null).map(([prop]) => prop))
    }

    if (adapter === 'html') {
      const said = Object.keys(signatures.exposed ?? {})
      const real = one.source.tag ? evidence.members[one.source.tag] : undefined
      if (one.source.tag && !real) failures.push(`${where} script: running the packed script does not define ${one.source.tag}`)
      if (real) {
        const wrong = both(said, [...real].filter((member) => !HOOKS.has(member)))
        if (said.length || wrong.length) put(where, 'exposed', 'script', wrong)
      }
      if (one.styles) put(where, 'stylesheet', 'stylesheet', new RegExp(`\\.ispa-${name}(?![a-z0-9]|-[a-z])`).test(evidence.sheet(path.basename(one.styles, '.css')) ?? '') ? [] : [`${one.styles} has no class ispa-${name}`])
    }
  }
  return { failures: [...new Set(failures)].sort(), checks }
}

/** One fault of each kind, put into a copy of an entry. The checks must report every one. */
export const SIGNATURE_MUTATIONS = {
  'a default of Vue is another value': { entry: 'vue/pagination', change: (one) => (one.signatures.props.pageSize.default = '20') },
  'a default of Vue is gone': { entry: 'vue/pagination', change: (one) => delete one.signatures.props.pageSize.default },
  'a default of React is another value': { entry: 'react/button', change: (one) => (one.signatures.props.variant.default = "'primary'") },
  'a default of Svelte is another value': { entry: 'svelte/button', change: (one) => (one.signatures.props.variant.default = "'primary'") },
  'a default of React is gone': { entry: 'react/popover', change: (one) => delete one.signatures.props.trigger.default },
  'the only default of React is gone': { entry: 'react/skeleton', change: (one) => delete one.signatures.props.lines.default },
  'a default of Svelte is gone': { entry: 'svelte/popover', change: (one) => delete one.signatures.props.trigger.default },
  'a default of Astro is another value': { entry: 'astro/popover', change: (one) => (one.signatures.props.trigger.default = "'click'") },
  'a default of Astro is gone': { entry: 'astro/popover', change: (one) => delete one.signatures.props.trigger.default },
  'a prop of Astro is another type': { entry: 'astro/popover', change: (one) => (one.signatures.props.title.type = 'number') },
  'a prop of Astro is gone': { entry: 'astro/popover', change: (one) => (one.api.props = one.api.props.filter((prop) => prop !== 'trigger')) },
  'a prop of Astro is made up': { entry: 'astro/popover', change: (one) => one.api.props.push('open') },
  'a member of a custom element is gone': { entry: 'html/tabs', change: (one) => delete one.signatures.exposed.select },
  'a default of Blade is another value': { entry: 'blade/pagination', change: (one) => (one.signatures.props[Object.keys(one.signatures.props)[0]].default = "'zz'") },
  'a prop of Blade is gone': { entry: 'blade/modal', change: (one) => (one.api.props = one.api.props.slice(1)) },
  'a required prop is not marked': { entry: 'react/table', change: (one) => delete one.signatures.props.columns.required },
  'an optional prop is marked as required': { entry: 'svelte/modal', change: (one) => (one.signatures.props.open.required = true) },
  'a two-way binding of Vue is gone': { entry: 'vue/table', change: (one) => delete one.signatures.models },
  'a two-way binding of Svelte is made up': { entry: 'svelte/button', change: (one) => (one.signatures.models = [{ prop: 'loading', bind: 'bind:loading' }]) },
  'the uncontrolled prop of React is made up': { entry: 'react/button', change: (one) => (one.signatures.models = [{ prop: 'loading', uncontrolled: 'defaultLoading' }]) },
  'the binding of a Svelte prop is written wrong': { entry: 'svelte/input', change: (one) => (one.signatures.models[0].bind = 'bind:text') },
  'an uncontrolled prop of React is left out': { entry: 'react/input', change: (one) => delete one.signatures.models },
  'an argument of an event is another type': { entry: 'react/pagination', change: (one) => (one.signatures.events.onChange.type = '(page: string, pageSize: number) => void') },
  'an argument of a Vue event is left out': { entry: 'vue/form', change: (one) => (one.signatures.events.finishFailed.type = '() => void') },
  'a slot of Vue hands over another name': { entry: 'vue/pricing-toggle', change: (one) => (one.signatures.slots.action.props = ['plan', 'index', 'period']) },
  'a snippet of Svelte is another type': { entry: 'svelte/modal', change: (one) => (one.signatures.slots.children.type = 'Snippet<[string]>') },
  'an exposed method has another signature': { entry: 'vue/date-picker', change: (one) => (one.signatures.exposed.open = '(at: Date) => void') },
  'a member of a custom element is made up': { entry: 'html/date-picker', change: (one) => (one.signatures.exposed.reset = '() => void') },
  'a named type lost a member': { entry: 'react/table', change: (one) => (one.signatures.types.ITableSorter = '{ columnKey?: string; }') },
  'a private type is called importable': { entry: 'vue/pricing-toggle', change: (one) => (one.signatures.importable.Plan = true) },
  'a deprecated prop is not marked': { entry: 'vue/alert', change: (one) => Object.values(one.signatures.props).forEach((prop) => delete prop.deprecated) },
  'the stylesheet is that of another component': { entry: 'html/avatar', change: (one) => Object.assign(one, { name: 'avatar', styles: '@ispa-tech/element-css/tabs.css' }) },
}

export function selfTestSignatures(details, evidence) {
  return Object.entries(SIGNATURE_MUTATIONS).flatMap(([title, { entry, change }]) => {
    const copy = structuredClone(details[entry])
    change(copy)
    if (isDeepStrictEqual(copy, details[entry])) return [`${title}: the fault changed nothing in ${entry}`]
    return verifySignatures({ [entry]: copy }, evidence).failures.length ? [] : [title]
  })
}
