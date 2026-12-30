// The names each adapter really uses for props, events and slots, read from its own sources.
// TypeScript is a tool of the repository, so it is loaded only when the registry is built.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type * as TS from 'typescript'
import { documentListeners, readDom, type DomFacts, type Listener } from './dom-reader.ts'
import type { Contract } from './index.ts'
import { signatureOf, type Signature } from './signatures.ts'
import { abs, find, read, ROOT } from './workspace.ts'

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
      /** Contract props accepted only because native attributes pass through the props type, with the kind of value that the contract has. */
      inherited: string[]
      /** Svelte props that take `bind:`. */
      bindable: string[]
      /** Contract names the adapter has no name of the same spelling for. */
      missing: Names
      /**
       * Contract events that nothing here raises under that name, but the browser has an event of it, so a page may still get one;
       * contract slots that the source neither names nor rules out.
       */
      unknown?: { events: string[]; slots?: string[] }
      /** Handlers of the framework that share a name with a contract event. Nothing in the component calls them. */
      native_handlers?: string[]
      /** Native attributes that share a name with a contract prop and take another kind of value: `title` of a skeleton. */
      native_props?: string[]
      unverified: boolean
      notes: string[]
    })

export type Source = { adapter: Adapter; name: string; file: string | null; absent: string; tag?: string | null; functions?: { name: string; file: string }[] }

/** `api.unknown`, left out when nothing is open. */
const unknownOf = (events: string[], slots: string[]) => ((events.length || slots.length) && { unknown: { events, ...(slots.length && { slots }) } })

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
    // As the packages are built.
    noUncheckedIndexedAccess: true,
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
  /** The parameter that holds the props, taken apart in the body. */
  let whole: string | undefined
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
    if (ts.isParameter(node) && ts.isIdentifier(node.name) && new RegExp(`^${wanted}\\b`).test(node.type?.getText(tree) ?? '')) whole = node.name.text
    if (!ts.isObjectBindingPattern(node)) return
    const owner = node.parent
    const isProps =
      (ts.isParameter(owner) && new RegExp(`^${wanted}\\b`).test(owner.type?.getText(tree) ?? '')) ||
      (ts.isVariableDeclaration(owner) && (/^(\$props\(\)|Astro\.props)$/.test(owner.initializer?.getText(tree) ?? '') || (whole !== undefined && owner.initializer?.getText(tree) === whole)))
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
  const { wanted, type, heritage, taken: defaults, bindable, symbols, open, checker, tree } = typedProps(source, built)
  const taken = [...defaults.keys()]

  const notes: string[] = []
  const local = (symbol: TS.Symbol) => symbol.declarations?.some(isLocal) ?? false
  const all = new Set([...symbols.map((symbol) => symbol.name), ...taken])
  const own = sorted([...symbols.filter(local).map((symbol) => symbol.name), ...taken])
  if (!type) notes.push(`no ${wanted} type found`)
  else if (heritage && !open && symbols.every(local)) notes.push('the inherited attributes did not resolve')
  const dom = adapter === 'astro' ? astroDom(source, built) : undefined
  const unverified = notes.length > 0 || Boolean(dom?.open.events.length)
  if (open) notes.push('the props type takes any other attribute')

  const isEvent = (name: string) => (adapter === 'react' ? /^on[A-Z]/ : /^on[a-z]/).test(name)
  const handler = (event: string) => [...all].find((name) => isEvent(name) && name.toLowerCase() === `on${event}`.toLowerCase())
  const slotTypes = adapter === 'react' ? /\bReact(Node|Element)\b/ : /\bSnippet\b/
  const text = read(file)

  let events: string[]
  let slots: string[]
  if (adapter === 'astro') {
    events = sorted(dom!.events.keys())
    notes.push(...unfollowed(dom!))
    slots = sorted([...matches(text, /<slot\s+name="([^"]+)"/g), ...matches(text, /Astro\.slots\.render\('([^']+)'/g), ...(/<slot\s*\/?>|slots\.(render|has)\('default'/.test(text) ? ['default'] : [])])
  } else {
    events = sorted(own.filter(isEvent))
    const declared = symbols.filter(local).filter((symbol) =>
      symbol.declarations!.some((node) => ts.isPropertySignature(node) && node.type && slotTypes.test(node.type.getText())),
    )
    // Only where the component takes it or its own type has it: every native attribute list has a `children` too.
    const children = own.includes('children') && /\bchildren\b/.test(text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/.*$/gm, ''))
    slots = sorted([...declared.map((symbol) => symbol.name), ...(children ? ['children'] : [])])
  }

  // A handler of the framework with the name of a contract event says nothing about the component: `onSelect` of React is about text.
  const native = adapter === 'astro' ? [] : contract.api.events.flatMap((event) => (events.includes(handler(event) ?? '') ? [] : (handler(event) ?? [])))
  const known = new Set([...slots, ...(adapter === 'astro' ? [] : own)].map(plain))
  const props = Object.keys(contract.api.props)
  // A native attribute that cannot take any kind of value that the contract gives the prop is another thing with the same name.
  const KINDS = { string: ts.TypeFlags.StringLike, number: ts.TypeFlags.NumberLike, boolean: ts.TypeFlags.BooleanLike }
  const otherKind = (name: string) => {
    const wanted = contract.api.props[name]!.type.split('|').map((one) => one.trim())
    if (!wanted.every((one) => one in KINDS)) return false
    const kinds = symbols.filter((symbol) => symbol.name === name).map((symbol) => checker.getTypeOfSymbolAtLocation(symbol, tree)).flatMap((one) => (one.isUnion() ? one.types : [one]))
    const loose = ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.TypeParameter
    return kinds.length > 0 && !kinds.some((one) => one.flags & loose || wanted.some((kind) => one.flags & KINDS[kind as keyof typeof KINDS]))
  }
  const shared = props.filter((name) => all.has(name) && !own.includes(name))
  const namesakes = sorted(shared.filter(otherKind))
  const slotless = contract.api.slots.filter((slot) => !known.has(plain(slot === 'default' && adapter !== 'astro' ? 'children' : slot)))
  // The keys of the items name slots at run time: any name can be one of them.
  const keyed = adapter === 'astro' && keyedSlots(text)
  const absent =
    adapter === 'astro'
      ? unraised(source.name, contract, events, dom!)
      : { missing: contract.api.events.filter((event) => !handler(event)), unknown: contract.api.events.filter((event) => handler(event) && !events.includes(handler(event)!)) }
  return {
    available: true,
    sources: [file],
    event_model: adapter === 'astro' ? 'dom' : 'callback',
    props: own.filter((name) => !isEvent(name)),
    events,
    slots,
    inherited: sorted(shared.filter((name) => !namesakes.includes(name))),
    bindable: sorted(bindable),
    missing: {
      props: unverified || open ? [] : props.filter((name) => !all.has(name) || namesakes.includes(name)),
      events: absent.missing,
      slots: keyed ? [] : slotless,
    },
    ...unknownOf(absent.unknown, keyed ? slotless : []),
    ...(native.length && { native_handlers: sorted(native) }),
    ...(namesakes.length && { native_props: namesakes }),
    unverified,
    notes,
  }
}

/** Whether an Astro component draws slots whose names are made at run time. */
export const keyedSlots = (text: string) => /Astro\.slots\.render\((?!')/.test(text)

const unfollowed = ({ open }: DomFacts) => sorted(open.events).map((call) => `an event name was not followed: ${call}`)
/** Events that a browser raises by itself. */
const BROWSER = new Set(['blur', 'cancel', 'change', 'click', 'close', 'error', 'focus', 'input', 'select', 'submit', 'toggle'])

/** The contract events that nothing raises: missing, or unknown where the browser has an event of that name or a name was not followed. */
function unraised(component: string, contract: Contract, events: string[], { open }: DomFacts) {
  const bare = (name: string) => plain(name.replace(/^ispa[:-]/, '').replace(new RegExp(`^${component}-`), ''))
  const own = new Set(events.map(bare))
  const left = contract.api.events.filter((event) => !own.has(bare(event)))
  const maybe = (event: string) => open.events.length > 0 || BROWSER.has(event)
  return { missing: left.filter((event) => !maybe(event)), unknown: left.filter(maybe) }
}

let listeners: { built: TS.Program; list: Listener[] } | undefined
/** What the script of plain HTML does for the class of a component, without a tag. */
export function listenersOf(component: string, built: TS.Program): Listener[] {
  if (listeners?.built !== built) listeners = { built, list: documentListeners(loadTs(), built) }
  return listeners!.list.filter((one) => one.blocks.has(component))
}

/** The files of an Astro component that write its markup: its own, and those that it shares with others and that are no component. */
export function astroMarkup(file: string): string {
  const shared = matches(read(file), /^import \w+(?:, \{[^}]*\})? from '(\.[^']+\.astro)'/gm).map((from) => path.posix.join(path.posix.dirname(file), from)).filter((one) => !/\/(i-[^/]+|script)\.astro$/.test(one))
  return [file, ...shared].map(read).join('\n')
}

const facts = new WeakMap<Source, DomFacts>()
const once = (source: Source, make: () => DomFacts) => {
  if (!facts.has(source)) facts.set(source, make())
  return facts.get(source)!
}
export const astroDom = (source: Source, built: TS.Program) =>
  once(source, () => {
    const markup = astroMarkup(source.file!)
    const scripted = /^import Script from/m.test(markup)
    return readDom(loadTs(), built, { files: elementFiles(markup), functions: scripted ? listenersOf(source.name, built).map((one) => one.node) : [] })
  })
export const htmlDom = (source: Source, built: TS.Program) =>
  once(source, () => readDom(loadTs(), built, { files: source.tag ? elementFiles(`<${source.tag}>`) : [], functions: listenersOf(source.name, built).map((one) => one.node) }))
export const bladeDom = (source: Source, built: TS.Program) =>
  once(source, () => readDom(loadTs(), built, { files: bladeScripts(source.file!), view: withoutComments(read(source.file!)) }))
const withoutComments = (view: string) => view.replace(/\{\{--[\s\S]*?--\}\}/g, '')

/** The Alpine data that a view starts, and the files of the plugin that define it. */
function bladeScripts(file: string): string[] {
  const index = read('packages/alpine/src/index.ts')
  return sorted(matches(withoutComments(read(file)), /['"=](ispa[A-Z][a-zA-Z]+)\b/g)).flatMap((data) => {
    const from = index.match(new RegExp(`import \\{[^}]*\\b${data}\\b[^}]*\\} from '\\./([^']+)'`))?.[1]
    return from ? [`packages/alpine/src/${from}`] : []
  })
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

/**
 * The components that draw the slots of a child: `readPanels(…, (type) => type === ITabPanel)` gives the parent the nodes of the child,
 * and `panel.slots.tab()` draws one. The template of the child does not name that slot.
 */
export function vueParents(name: string): { file: string; code: string; slots: string[] }[] {
  const child = `I${name.replace(/(^|-)([a-z])/g, (_, __, letter: string) => letter.toUpperCase())}`
  return find('packages/vue/src/components/*.vue').flatMap((file) => {
    const code = (script(file) ?? '').replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, '')
    const slots = new RegExp(`\\btype === ${child}\\b`).test(code) ? matches(code, /\w\.slots\.([a-zA-Z]+)/g) : []
    return slots.length ? [{ file, code, slots }] : []
  })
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
  const parents = vueParents(source.name)
  const slots = sorted([...slotTags.filter((tag) => !/(^|\s):name=/.test(tag)).map((tag) => tag.match(/(?:^|\s)name="([^"]+)"/)?.[1] ?? 'default'), ...called, ...parents.flatMap((one) => one.slots)])
  const props = sorted(found.defineProps ?? [])
  const events = sorted(found.defineEmits ?? [])
  const lacking = (wanted: string[], have: string[]) => wanted.filter((name) => !have.includes(name))
  return {
    available: true,
    sources: [file, ...parents.map((one) => one.file)],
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

/** Whether a view draws slots whose names are made at run time: `$__data['panel'.$index]`. */
export const keyedView = (view: string) => /\$__data\['[^']*'\s*\./.test(view)

function blade(source: Source, contract: Contract, built: TS.Program): AdapterApi {
  const file = source.file!
  const text = read(file)
  const declared = bladeProps(text)
  const props = sorted(declared?.keys() ?? [])
  const notes: string[] = declared ? [] : ['the @props list was not read']

  const code = text.replace(/\{\{--[\s\S]*?--\}\}/g, '')
  // The first list of slots after "How to use it:", over as many lines as it takes and without what stands in brackets.
  let usage = text.match(/How to use it:([\s\S]*?)--\}\}/)?.[1] ?? ''
  while (/\([^()]*\)/.test(usage)) usage = usage.replace(/\([^()]*\)/g, '')
  const clause = usage.match(/(?:^|[.;])\s*slots?\s+([^.;]*)/)?.[1] ?? ''
  if (keyedView(code)) notes.push('a slot name is built at run time')
  const listed = clause.replace(/\band so on\b/, '').split(/,|\band\b/).flatMap((part) => part.trim().match(/^(?!none\b)[a-zA-Z][a-zA-Z-]*/)?.[0].replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) ?? [])
  const tested = matches(code, /isset\(\$([a-zA-Z]+)\)/g).filter((name) => name !== 'slot' && !new RegExp(`\\$${name}\\s*=[^=]`).test(code))
  const looped = /\bas \$slot\b/.test(code)
  const used = (slot: string) => !(slot === 'default' && looped) && new RegExp(`\\$${slot === 'default' ? 'slot' : slot}\\b`).test(code)
  const unused = listed.filter((slot) => !used(slot))
  if (unused.length) notes.push(`slots named only in the comment: ${unused.join(', ')}`)
  const slots = sorted([...listed.filter(used), ...tested.filter((name) => !props.includes(name)), ...(!looped && /\$slot\b/.test(code) ? ['default'] : [])])

  const slotless = contract.api.slots.filter((slot) => !slots.map(plain).includes(plain(slot)))
  // A view that prints a prop as content prints a slot of that name too, because Blade puts both in one variable. Nothing says that it may.
  const open = slotless.filter((slot) => new RegExp(`(?<!["'])\\{\\{ \\$${slot}\\b`).test(code))

  const dom = bladeDom(source, built)
  const scripts = bladeScripts(file)
  const events = sorted(dom.events.keys())
  notes.push(...unfollowed(dom))
  const absent = unraised(source.name, contract, events, dom)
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
      events: absent.missing,
      slots: slotless.filter((slot) => !open.includes(slot)),
    },
    ...unknownOf(absent.unknown, open),
    unverified: notes.length > 0,
    notes,
  }
}

function html(source: Source, contract: Contract, built: TS.Program): AdapterApi {
  const files = source.tag ? elementFiles(`<${source.tag}>`) : []
  const listened = listenersOf(source.name, built)
  const dom = htmlDom(source, built)
  const events = sorted(dom.events.keys())
  const absent = unraised(source.name, contract, events, dom)
  return {
    available: true,
    sources: sorted([source.file!, ...files, ...listened.map((one) => one.source)]),
    event_model: 'dom',
    props: sorted(dom.attributes),
    events,
    slots: [],
    inherited: [],
    bindable: [],
    missing: { props: [], events: absent.missing, slots: [] },
    ...unknownOf(absent.unknown, []),
    unverified: true,
    notes: [
      source.tag
        ? `props are the attributes <${source.tag}> reads itself; contract names are not matched against the markup`
        : 'styled markup without an element of its own: no prop API to read, contract names are not matched',
      ...unfollowed(dom),
    ],
  }
}

/** What every adapter of every source accepts. */
export function adapterApis(sources: Source[], contracts: Map<string, Contract>): { api: AdapterApi; signature: Signature | null; script?: Omit<Listener, 'node' | 'blocks'>[] }[] {
  const isTyped = (source: Source) => source.file && source.adapter !== 'blade' && source.adapter !== 'html'
  // The scripts of plain HTML and of Alpine too: the events of the DOM adapters are raised there.
  const built = program([...sources.filter(isTyped).map((source) => source.file!), ...sorted(sources.flatMap((source) => source.functions?.map((one) => one.file) ?? [])), 'packages/html/src/index.ts', 'packages/alpine/src/index.ts', ...['vue', 'react', 'svelte', 'astro'].map((adapter) => `packages/${adapter}/src/index.ts`)])
  return sources.map((source) => {
    if (!source.file) return { api: { available: false, reason: source.absent }, signature: null }
    const contract = contracts.get(source.name)!
    const api = source.adapter === 'vue' ? vue(source, contract) : source.adapter === 'html' ? html(source, contract, built) : source.adapter === 'blade' ? blade(source, contract, built) : typed(source, contract, built)
    const script = source.adapter === 'html' ? listenersOf(source.name, built).map(({ does, source: file }) => ({ does, source: file })) : []
    return { api, signature: api.available ? signatureOf(source, api, built) : null, ...(script.length && { script }) }
  })
}
