// The names each adapter really uses for props, events and slots, read from its own sources.
// TypeScript is a tool of the repository, so it is loaded only when the registry is built.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type * as TS from 'typescript'
import { DEFAULT_DIR, type Contract } from './index.ts'

const ROOT = path.resolve(DEFAULT_DIR, '../../..')
const abs = (file: string) => path.join(ROOT, file)
const read = (file: string) => readFileSync(abs(file), 'utf8')
const loadTs = () => createRequire(import.meta.url)('typescript') as typeof TS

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

const sorted = (list: Iterable<string>) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'en'))
const plain = (name: string) => name.replace(/-/g, '').toLowerCase()
const pascal = (name: string) => name.split('-').map((part) => part[0]!.toUpperCase() + part.slice(1)).join('')
const matches = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1]!)
/** The TypeScript of a Svelte or Astro file. */
const script = (file: string) =>
  file.endsWith('.astro')
    ? read(file).match(/^---\n([\s\S]*?)\n---$/m)?.[1]
    : matches(read(file), /^<script\b[^>]*>\n([\s\S]*?)^<\/script>/gm).join('\n')
const virtualName = (file: string) => (/\.(svelte|astro)$/.test(file) ? abs(`${file}.registry.ts`) : abs(file))

/** One program for every typed source, so the libraries are read once. */
function program(files: string[]) {
  const ts = loadTs()
  const virtual = new Map(files.filter((file) => /\.(svelte|astro)$/.test(file)).map((file) => [virtualName(file), script(file) ?? '']))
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
  host.getSourceFile = (file, language, ...rest) => {
    const text = virtual.get(file)
    return text === undefined ? getSourceFile(file, language, ...rest) : ts.createSourceFile(file, text, language, true)
  }
  return ts.createProgram(files.map(virtualName), options, host)
}

function walk(node: TS.Node, visit: (node: TS.Node) => void) {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

/** React, Svelte and Astro: the props type, resolved by the type checker, and the names the component takes out of it. */
function typed(source: Source, contract: Contract, built: TS.Program): AdapterApi {
  const ts = loadTs()
  const adapter = source.adapter as 'react' | 'svelte' | 'astro'
  const file = source.file!
  const tree = built.getSourceFile(virtualName(file))!
  const checker = built.getTypeChecker()
  const wanted = adapter === 'react' ? `I${pascal(source.name)}Props` : 'Props'

  let type: TS.Type | undefined
  let heritage = false
  const taken: string[] = []
  const bindable: string[] = []
  walk(tree, (node) => {
    if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name.text === wanted) {
      type = checker.getTypeAtLocation(node.name)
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
      (ts.isParameter(owner) && owner.type?.getText(tree).startsWith(`I${pascal(source.name)}`)) ||
      (ts.isVariableDeclaration(owner) && /^(\$props\(\)|Astro\.props)$/.test(owner.initializer?.getText(tree) ?? ''))
    if (!isProps) return
    for (const element of node.elements) {
      if (element.dotDotDotToken) continue
      const name = (element.propertyName ?? element.name).getText(tree).replace(/^['"]|['"]$/g, '')
      taken.push(name)
      if (element.initializer?.getText(tree).startsWith('$bindable')) bindable.push(name)
    }
  })

  const notes: string[] = []
  // The members of every branch of a union.
  const symbols = (type?.isUnion() ? type.types : type ? [type] : []).flatMap((one) => checker.getPropertiesOfType(one))
  const local = (symbol: TS.Symbol) => symbol.declarations?.some((node) => node.getSourceFile().fileName.startsWith(abs('packages/'))
    && !node.getSourceFile().fileName.includes('node_modules')) ?? false
  const all = new Set([...symbols.map((symbol) => symbol.name), ...taken])
  const own = sorted([...symbols.filter(local).map((symbol) => symbol.name), ...taken])
  if (!type) notes.push(`no ${wanted} type found`)
  else if (heritage && symbols.every(local)) notes.push('the inherited attributes did not resolve')
  const unverified = notes.length > 0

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
    const children = /\bchildren\b/.test(text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/.*$/gm, ''))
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
      props: unverified ? [] : props.filter((name) => !all.has(name)),
      events: adapter === 'astro' ? [] : contract.api.events.filter((event) => !handler(event)),
      slots: contract.api.slots.filter((slot) => !known.has(plain(slot === 'default' && adapter !== 'astro' ? 'children' : slot))),
    },
    unverified,
    notes,
  }
}

/** The files of the plain HTML elements named in a text. */
function elementFiles(text: string): string[] {
  const index = read('packages/html/src/index.ts')
  return sorted(matches(text, /[<'"](ispa-[a-z-]+)[\s>'"]/g)).flatMap((tag) => {
    const type = index.match(new RegExp(`'${tag}':\\s*(\\w+)`))?.[1]
    const from = type && index.match(new RegExp(`import \\{[^}]*\\b${type}\\b[^}]*\\} from '\\./([^']+)'`))?.[1]
    return from ? [`packages/html/src/${from}`] : []
  })
}
const dispatched = (text: string) => matches(text, /(?:new (?:Custom)?Event|\$dispatch)\(\s*'([^']+)'/g)
const domEvents = (text: string) => sorted(elementFiles(text).flatMap((file) => dispatched(read(file))))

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
  walk(tree, (node) => {
    if (!ts.isCallExpression(node) || !/^define(Props|Emits)$/.test(node.expression.getText(tree))) return
    const macro = node.expression.getText(tree)
    const [argument] = node.arguments
    const [generic] = node.typeArguments ?? []
    if (argument && ts.isObjectLiteralExpression(argument) && argument.properties.every((one) => one.name))
      found[macro] = argument.properties.filter(isPublic).map((one) => key(one.name!))
    else if (argument && ts.isArrayLiteralExpression(argument)) found[macro] = argument.elements.map(key)
    else if (generic && ts.isTypeLiteralNode(generic) && generic.members.every((one) => one.name)) found[macro] = generic.members.filter(isPublic).map((one) => key(one.name!))
    else notes.push(`${macro} is not a literal`)
  })
  const template = text.slice(text.indexOf('\n<template>')).replace(/<!--[\s\S]*?-->/g, '')
  const slotTags = matches(template, /<slot\b((?:[^>"]|"[^"]*")*?)\/?>/g)
  if (slotTags.some((tag) => /(^|\s):name=/.test(tag))) notes.push('a slot name is built at run time')
  // A slot drawn by a render function is read from what `useSlots()` returned.
  const holder = code.match(/const (\w+) = useSlots\(\)/)?.[1]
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

function blade(source: Source, contract: Contract): AdapterApi {
  const file = source.file!
  const text = read(file)
  const block = text.match(/@props\(\[([\s\S]*?)\n\]\)/)?.[1]
  const props = sorted(matches(block ?? '', /^\s*'([^']+)'/gm))
  const notes: string[] = block === undefined ? ['no @props list found'] : []

  const code = text.replace(/\{\{--[\s\S]*?--\}\}/g, '')
  const clause = text.match(/How to use it:[^\n]*?\bslots? ([^\n]*)/)?.[1]?.replace(/\([^)]*\)/g, '').split('.')[0] ?? ''
  const listed = clause.split(',').flatMap((part) => part.trim().match(/^[a-zA-Z]+/)?.[0] ?? [])
  const tested = matches(code, /isset\(\$([a-zA-Z]+)\)/g).filter((name) => !new RegExp(`\\$${name}\\s*=[^=]`).test(code))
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
      props: block === undefined ? [] : Object.keys(contract.api.props).filter((name) => ![...props, ...forwarded].map(plain).includes(plain(name))),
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
export function adapterApis(sources: Source[], contracts: Map<string, Contract>): AdapterApi[] {
  const isTyped = (source: Source) => source.file && ['react', 'svelte', 'astro'].includes(source.adapter)
  const built = program(sources.filter(isTyped).map((source) => source.file!))
  return sources.map((source) => {
    if (!source.file) return { available: false, reason: source.absent }
    const contract = contracts.get(source.name)!
    if (source.adapter === 'vue') return vue(source, contract)
    if (source.adapter === 'html') return html(source)
    if (source.adapter === 'blade') return blade(source, contract)
    return typed(source, contract, built)
  })
}
