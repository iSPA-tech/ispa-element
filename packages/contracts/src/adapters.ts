// The names each adapter really uses for props, events and slots, read from its own sources.
// TypeScript is a tool of the repository, so it is loaded only when the registry is built.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type * as TS from 'typescript'
import type { Contract } from './index.ts'
import { signatureOf, type Signature } from './signatures.ts'
import { abs, read, ROOT } from './workspace.ts'

export const loadTs = () => createRequire(import.meta.url)('typescript') as typeof TS

export type Adapter = 'vue' | 'react' | 'svelte' | 'astro' | 'html' | 'blade'
type Names = { props: string[]; events: string[]; slots: string[] }

export type AdapterApi =
  | { available: false; reason: string }
  | (Names & {
      available: true
      sources: string[]
      /** `emit`: Vue events. `callback`: function props. `dom`: events of the element. */
      event_model: 'emit' | 'callback' | 'dom'
      /** Contract props accepted only because native attributes pass through the props type. */
      inherited: string[]
      /** Svelte props that take `bind:`. */
      bindable: string[]
      /** Contract names the adapter has no name of the same spelling for. */
      missing: Names
      unverified: boolean
      notes: string[]
    })

export type Source = { adapter: Adapter; name: string; file: string | null; absent: string; tag?: string | null }

export const sorted = (list: Iterable<string>) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'en'))
const plain = (name: string) => name.replace(/-/g, '').toLowerCase()
const pascal = (name: string) => name.split('-').map((part) => part[0]!.toUpperCase() + part.slice(1)).join('')
const matches = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1]!)
/** The TypeScript of a Svelte or Astro file. */
const script = (file: string) =>
  file.endsWith('.astro')
    ? read(file).match(/^---\n([\s\S]*?)\n---$/m)?.[1]
    : matches(read(file), /^<script\b[^>]*>\n([\s\S]*?)^<\/script>/gm).join('\n')
const COMPONENT_FILE = /\.(svelte|astro|vue)$/
/** The name under which the TypeScript of a component file is in the program. */
export const virtualName = (file: string) => (COMPONENT_FILE.test(file) ? abs(`${file}.registry.ts`) : abs(file))

/** One program for every typed source, so the libraries are read once. */
function program(files: string[]) {
  const ts = loadTs()
  const virtual = new Map<string, string>()
  const add = (file: string) => {
    const name = virtualName(file)
    if (name !== abs(file) && !virtual.has(name)) virtual.set(name, script(file) ?? '')
    return name
  }
  const options: TS.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.Preserve,
    allowImportingTsExtensions: true,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
    types: [],
  }
  const host = ts.createCompilerHost(options, true)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = (file) => virtual.has(file) || fileExists(file)
  host.readFile = (file) => virtual.get(file) ?? readFile(file)
  // A component file that another file imports is read the same way, so a type that it exports is found.
  host.resolveModuleNameLiterals = (literals, from, redirected, all) =>
    literals.map(({ text }) => {
      const target = path.resolve(path.dirname(from), text)
      if (text.startsWith('.') && COMPONENT_FILE.test(text) && existsSync(target)) return { resolvedModule: { resolvedFileName: add(path.relative(ROOT, target)), extension: ts.Extension.Ts } }
      return ts.resolveModuleName(text, from, all, host, undefined, redirected)
    })
  host.getSourceFile = (file, language, ...rest) => {
    const text = virtual.get(file)
    return text === undefined ? getSourceFile(file, language, ...rest) : ts.createSourceFile(file, text, language, true)
  }
  return ts.createProgram(files.map(add), options, host)
}

export function walk(node: TS.Node, visit: (node: TS.Node) => void) {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

/** React, Svelte and Astro: the props type, resolved by the type checker, and the names the component takes out of it. */
export function typedProps(source: Source, built: TS.Program) {
  const ts = loadTs()
  const adapter = source.adapter as 'react' | 'svelte' | 'astro'
  const tree = built.getSourceFile(virtualName(source.file!))!
  const checker = built.getTypeChecker()
  const wanted = adapter === 'react' ? `I${pascal(source.name)}Props` : 'Props'

  let type: TS.Type | undefined
  let declared: TS.Node | undefined
  let heritage = false
  /** Name -> its default, when the component gives one where it takes the prop. */
  const taken = new Map<string, TS.Expression | undefined>()
  const bindable: string[] = []
  walk(tree, (node) => {
    if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name.text === wanted) {
      type = checker.getTypeAtLocation(node.name)
      declared = node
      heritage = ts.isInterfaceDeclaration(node) && Boolean(node.heritageClauses)
    }
    // Without a `Props` interface the type is written on the `$props()` call.
    if (!type && ts.isVariableDeclaration(node) && node.type && node.initializer?.getText(tree) === '$props()') {
      type = checker.getTypeAtLocation(node.type)
      heritage = true
    }
    if (!ts.isObjectBindingPattern(node)) return
    const owner = node.parent
    const isProps =
      (ts.isParameter(owner) && new RegExp(`^${wanted}\\b`).test(owner.type?.getText(tree) ?? '')) ||
      (ts.isVariableDeclaration(owner) && /^(\$props\(\)|Astro\.props)$/.test(owner.initializer?.getText(tree) ?? ''))
    if (!isProps) return
    for (const element of node.elements) {
      if (element.dotDotDotToken) continue
      const name = (element.propertyName ?? element.name).getText(tree).replace(/^['"]|['"]$/g, '')
      const bound = element.initializer?.getText(tree).startsWith('$bindable') ? (element.initializer as TS.CallExpression) : undefined
      taken.set(name, bound ? bound.arguments[0] : element.initializer)
      if (bound) bindable.push(name)
    }
  })
  // The members of every branch of a union.
  const branches = type?.isUnion() ? type.types : type ? [type] : []
  const symbols = branches.flatMap((one) => checker.getPropertiesOfType(one))
  // `[attribute: string]: any`: every name is accepted, so a name that is not listed is not known to be missing.
  const open = branches.some((one) => one.getStringIndexType())
  return { tree, checker, wanted, open, type, declared, heritage, taken, bindable, branches: branches.length, symbols }
}

/** Whether a declaration is in a package of this repository. */
export const isLocal = (node: TS.Node) => {
  const { fileName } = node.getSourceFile()
  return fileName.startsWith(abs('packages/')) && !fileName.includes('node_modules')
}

function typed(source: Source, contract: Contract, built: TS.Program): AdapterApi {
  const ts = loadTs()
  const adapter = source.adapter as 'react' | 'svelte' | 'astro'
  const file = source.file!
  const { wanted, type, heritage, taken: defaults, bindable, symbols, open } = typedProps(source, built)
  const taken = [...defaults.keys()]

  const notes: string[] = []
  const local = (symbol: TS.Symbol) => symbol.declarations?.some(isLocal) ?? false
  const all = new Set([...symbols.map((symbol) => symbol.name), ...taken])
  const own = sorted([...symbols.filter(local).map((symbol) => symbol.name), ...taken])
  if (!type) notes.push(`no ${wanted} type found`)
  else if (heritage && !open && symbols.every(local)) notes.push('the inherited attributes did not resolve')
  const unverified = notes.length > 0
  if (open) notes.push('the props type takes any other attribute')

  const isEvent = (name: string) => (adapter === 'react' ? /^on[A-Z]/ : /^on[a-z]/).test(name)
  const handler = (event: string) => [...all].find((name) => isEvent(name) && name.toLowerCase() === `on${event}`.toLowerCase())
  const slotTypes = adapter === 'react' ? /\bReact(Node|Element)\b/ : /\bSnippet\b/
  const text = read(file)

  let events: string[]
  let slots: string[]
  if (adapter === 'astro') {
    events = domEvents(text)
    slots = sorted([...matches(text, /<slot\s+name="([^"]+)"/g), ...(/<slot\s*\/?>|slots\.(render|has)\('default'/.test(text) ? ['default'] : [])])
  } else {
    events = sorted([...own.filter(isEvent), ...contract.api.events.flatMap((event) => handler(event) ?? [])])
    const declared = symbols.filter(local).filter((symbol) =>
      symbol.declarations!.some((node) => ts.isPropertySignature(node) && node.type && slotTypes.test(node.type.getText())),
    )
    // Only where the component takes it or its own type has it: every native attribute list has a `children` too.
    const children = own.includes('children') && /\bchildren\b/.test(text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/.*$/gm, ''))
    slots = sorted([...declared.map((symbol) => symbol.name), ...(children ? ['children'] : [])])
  }

  const known = new Set([...slots, ...(adapter === 'astro' ? [] : own)].map(plain))
  const props = Object.keys(contract.api.props)
  return {
    available: true,
    sources: [file],
    event_model: adapter === 'astro' ? 'dom' : 'callback',
    props: own.filter((name) => !isEvent(name)),
    events,
    slots,
    inherited: sorted(props.filter((name) => all.has(name) && !own.includes(name))),
    bindable: sorted(bindable),
    missing: {
      props: unverified || open ? [] : props.filter((name) => !all.has(name)),
      events: adapter === 'astro' ? [] : contract.api.events.filter((event) => !handler(event)),
      slots: contract.api.slots.filter((slot) => !known.has(plain(slot === 'default' && adapter !== 'astro' ? 'children' : slot))),
    },
    unverified,
    notes,
  }
}

/** The files of the plain HTML elements named in a text. */
export function elementFiles(text: string): string[] {
  const index = read('packages/html/src/index.ts')
  return sorted(matches(text, /[<'"](ispa-[a-z-]+)[\s>'"]/g)).flatMap((tag) => {
    const type = index.match(new RegExp(`'${tag}':\\s*(\\w+)`))?.[1]
    const from = type && index.match(new RegExp(`import \\{[^}]*\\b${type}\\b[^}]*\\} from '\\./([^']+)'`))?.[1]
    return from ? [`packages/html/src/${from}`] : []
  })
}
const dispatched = (text: string) => matches(text, /(?:new (?:Custom)?Event|\$dispatch)\(\s*'([^']+)'/g)
const domEvents = (text: string) => sorted(elementFiles(text).flatMap((file) => dispatched(read(file))))

/** What a component declares: the arguments of `defineProps` and `defineEmits`, or `props` and `emits` of `defineComponent`. */
export function vueDeclarations(tree: TS.SourceFile) {
  const ts = loadTs()
  const out: { macro: string; argument?: TS.Expression; generic?: TS.TypeNode }[] = []
  walk(tree, (node) => {
    if (!ts.isCallExpression(node)) return
    const called = node.expression.getText(tree)
    const [argument] = node.arguments
    if (/^define(Props|Emits)$/.test(called)) out.push({ macro: called, argument, generic: node.typeArguments?.[0] })
    // Only the component of the file: a helper component beside it is not exported.
    if (called !== 'defineComponent' || !ts.isExportAssignment(node.parent) || !argument || !ts.isObjectLiteralExpression(argument)) return
    for (const one of argument.properties)
      if (ts.isPropertyAssignment(one) && /^(props|emits)$/.test(one.name.getText(tree))) out.push({ macro: one.name.getText(tree) === 'props' ? 'defineProps' : 'defineEmits', argument: one.initializer })
  })
  return out
}

/** The event of a call signature `(e: 'name', …): void`. */
export function eventOf(member: TS.TypeElement): string | undefined {
  const ts = loadTs()
  const first = ts.isCallSignatureDeclaration(member) ? member.parameters[0]?.type : undefined
  return first && ts.isLiteralTypeNode(first) && ts.isStringLiteral(first.literal) ? first.literal.text : undefined
}

function vue(source: Source, contract: Contract): AdapterApi {
  const ts = loadTs()
  const file = source.file!
  const text = read(file)
  const code = script(file) ?? ''
  const tree = ts.createSourceFile(`${file}.ts`, code, ts.ScriptTarget.ESNext, true)
  const found: Record<string, string[]> = {}
  const notes: string[] = []
  // A prop marked `@internal` is not part of the public API.
  const isPublic = (one: TS.Node) => !ts.getJSDocTags(one).some((tag) => tag.tagName.text === 'internal')
  const key = (node: TS.Node) => node.getText(tree).replace(/^['"]|['"]$/g, '')
  for (const { macro, argument, generic } of vueDeclarations(tree)) {
    if (argument && ts.isObjectLiteralExpression(argument) && argument.properties.every((one) => one.name))
      found[macro] = argument.properties.filter(isPublic).map((one) => key(one.name!))
    else if (argument && ts.isArrayLiteralExpression(argument)) found[macro] = argument.elements.map(key)
    else if (generic && ts.isTypeLiteralNode(generic) && generic.members.every((one) => one.name)) found[macro] = generic.members.filter(isPublic).map((one) => key(one.name!))
    // `(e: 'change', value: string): void`: the event is the type of the first parameter.
    else if (generic && ts.isTypeLiteralNode(generic) && generic.members.every((one) => eventOf(one))) found[macro] = generic.members.map((one) => eventOf(one)!)
    else notes.push(`${macro} is not a literal`)
  }
  const template = text.slice(text.indexOf('\n<template>')).replace(/<!--[\s\S]*?-->/g, '')
  const slotTags = matches(template, /<slot\b((?:[^>"]|"[^"]*")*?)\/?>/g)
  if (slotTags.some((tag) => /(^|\s):name=/.test(tag))) notes.push('a slot name is built at run time')
  // A slot drawn by a render function is read from what `useSlots()` returned.
  const holder = code.match(/const (\w+) = useSlots\(\)/)?.[1] ?? (/\bsetup\([^)]*\{[^}]*\bslots\b/.test(code) ? 'slots' : undefined)
  const called = holder ? matches(code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), new RegExp(`(?<![.\\w])${holder}\\.([a-zA-Z]+)`, 'g')) : []
  const slots = sorted([...slotTags.map((tag) => tag.match(/(?:^|\s)name="([^"]+)"/)?.[1] ?? 'default'), ...called])
  const props = sorted(found.defineProps ?? [])
  const events = sorted(found.defineEmits ?? [])
  const lacking = (wanted: string[], have: string[]) => wanted.filter((name) => !have.includes(name))
  return {
    available: true,
    sources: [file],
    event_model: 'emit',
    props,
    events,
    slots,
    inherited: [],
    bindable: [],
    missing: { props: lacking(Object.keys(contract.api.props), props), events: lacking(contract.api.events, events), slots: lacking(contract.api.slots, slots) },
    unverified: notes.length > 0,
    notes,
  }
}

/** The names of `@props([…])` with the text of their defaults. A view without `@props` declares none; null when the list cannot be read. */
export function bladeProps(view: string): Map<string, string | undefined> | null {
  const text = view.replace(/\{\{--[\s\S]*?--\}\}/g, '')
  const start = text.indexOf('@props([')
  const out = new Map<string, string | undefined>()
  if (start < 0) return out
  // The entries at the first level: brackets, strings and comments are stepped over.
  const parts: string[] = []
  let depth = 0
  let part = ''
  for (const [token] of text.slice(start + '@props(['.length).matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/\/.*|\/\*[\s\S]*?\*\/|[\s\S]/g)) {
    if (/^\/[/*]/.test(token)) continue
    if (/^[[(]$/.test(token)) depth++
    if (/^[\])]$/.test(token) && --depth < 0) break
    if (token === ',' && depth === 0) {
      parts.push(part)
      part = ''
    } else part += token
  }
  if (depth >= 0) return null
  for (const one of [...parts, part].map((entry) => entry.trim()).filter(Boolean)) {
    const [, name, value] = one.match(/^'([^']+)'(?:\s*=>\s*([\s\S]+))?$/) ?? []
    if (!name) return null
    out.set(name, value)
  }
  return out
}

function blade(source: Source, contract: Contract): AdapterApi {
  const file = source.file!
  const text = read(file)
  const declared = bladeProps(text)
  const props = sorted(declared?.keys() ?? [])
  const notes: string[] = declared ? [] : ['the @props list was not read']

  const code = text.replace(/\{\{--[\s\S]*?--\}\}/g, '')
  const clause = text.match(/How to use it:[^\n]*?\bslots? ([^\n]*)/)?.[1]?.replace(/\([^)]*\)/g, '').split(/[.;]/)[0] ?? ''
  const listed = clause.split(',').flatMap((part) => part.trim().match(/^(?!none\b)[a-zA-Z][a-zA-Z-]*/)?.[0].replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) ?? [])
  const tested = matches(code, /isset\(\$([a-zA-Z]+)\)/g).filter((name) => name !== 'slot' && !new RegExp(`\\$${name}\\s*=[^=]`).test(code))
  const looped = /\bas \$slot\b/.test(code)
  const used = (slot: string) => !(slot === 'default' && looped) && new RegExp(`\\$${slot === 'default' ? 'slot' : slot}\\b`).test(code)
  const unused = listed.filter((slot) => !used(slot))
  if (unused.length) notes.push(`slots named only in the comment: ${unused.join(', ')}`)
  const slots = sorted([...listed.filter(used), ...tested.filter((name) => !props.includes(name)), ...(!looped && /\$slot\b/.test(code) ? ['default'] : [])])

  // The Alpine data the template starts, and the files of the plugin that define it.
  const index = read('packages/alpine/src/index.ts')
  const scripts = sorted(matches(code, /['"=](ispa[A-Z][a-zA-Z]+)\b/g)).flatMap((data) => {
    const from = index.match(new RegExp(`import \\{[^}]*\\b${data}\\b[^}]*\\} from '\\./([^']+)'`))?.[1]
    return from ? [`packages/alpine/src/${from}`] : []
  })
  const events = sorted(
    [code, ...scripts.map(read)].flatMap((one) => {
      // `ispa-${name}` is sent by `request('<name>')`.
      const built = one.includes('`ispa-${name}`') ? matches(one, /\brequest\('([a-z]+)'/g).map((name) => `ispa-${name}`) : []
      return [...dispatched(one), ...built]
    }),
  )
  const forwarded = matches(code, /\$attributes->(?:get|has)\('([^']+)'/g)
  return {
    available: true,
    sources: [file, ...scripts],
    event_model: 'dom',
    props,
    events,
    slots,
    inherited: [],
    bindable: [],
    missing: {
      props: !declared ? [] : Object.keys(contract.api.props).filter((name) => ![...props, ...forwarded].map(plain).includes(plain(name))),
      events: [],
      slots: contract.api.slots.filter((slot) => !slots.map(plain).includes(plain(slot))),
    },
    unverified: notes.length > 0,
    notes,
  }
}

function html(source: Source): AdapterApi {
  const files = source.tag ? elementFiles(`<${source.tag}>`) : []
  const code = files.map(read).join('\n')
  return {
    available: true,
    sources: [source.file!, ...files],
    event_model: 'dom',
    props: sorted(matches(code, /\b(?:this|self)\.(?:get|has)Attribute\('([^']+)'\)/g)),
    events: sorted(dispatched(code)),
    slots: [],
    inherited: [],
    bindable: [],
    missing: { props: [], events: [], slots: [] },
    unverified: true,
    notes: [
      source.tag
        ? `props are the attributes <${source.tag}> reads itself; contract names are not matched against the markup`
        : 'styled markup without an element of its own: no prop API to read, contract names are not matched',
    ],
  }
}

/** What every adapter of every source accepts. */
export function adapterApis(sources: Source[], contracts: Map<string, Contract>): { api: AdapterApi; signature: Signature | null }[] {
  const isTyped = (source: Source) => source.file && source.adapter !== 'blade' && source.adapter !== 'html'
  // The scripts of plain HTML and of Alpine too: the events of the DOM adapters are raised there.
  const built = program([...sources.filter(isTyped).map((source) => source.file!), 'packages/html/src/index.ts', 'packages/alpine/src/index.ts'])
  return sources.map((source) => {
    if (!source.file) return { api: { available: false, reason: source.absent }, signature: null }
    const contract = contracts.get(source.name)!
    const api = source.adapter === 'vue' ? vue(source, contract) : source.adapter === 'html' ? html(source) : source.adapter === 'blade' ? blade(source, contract) : typed(source, contract, built)
    return { api, signature: api.available ? signatureOf(source, api, built) : null }
  })
}
