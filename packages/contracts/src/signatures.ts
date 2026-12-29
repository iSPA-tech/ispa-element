// What the names of an adapter mean: types, defaults, event signatures, what a slot hands over and what a component exposes.
// Everything is quoted from the source or printed by the type checker. What cannot be read is named in `not_read`, never guessed.
import type * as TS from 'typescript'
import { bladeProps, elementFiles, eventOf, isLocal, loadTs, sorted, typedProps, virtualName, vueDeclarations, walk, type AdapterApi, type Source } from './adapters.ts'
import { read } from './workspace.ts'


export type PropSignature = { type?: string; required?: true; default?: string; doc?: string; deprecated?: string }
export type EventSignature = { type?: string; calls?: string[]; doc?: string }
export type SlotSignature = { type?: string; props?: string[]; doc?: string }
export type Model = { prop?: string; bind?: string; event?: string; uncontrolled?: string }
export type Message = { kind: 'warn' | 'error' | 'throw'; text: string; file: string }
export type Signature = {
  doc?: string
  props?: Record<string, PropSignature>
  events?: Record<string, EventSignature>
  slots?: Record<string, SlotSignature>
  exposed?: Record<string, string>
  models?: Model[]
  /** The types of the library that the signatures name, written out. */
  types?: Record<string, string>
  /** Contract props that this adapter spells another way, such as `readonly` and `readOnly`. Only the spelling is compared. */
  renamed?: Record<string, string>
  messages?: Message[]
  uses?: { components?: string[]; imports?: string[] }
  not_read: string[]
}

type Available = Extract<AdapterApi, { available: true }>
type Reader = ReturnType<typeof reader>

/** On one line; the stars that begin the lines of a comment go. */
const oneLine = (text: string) => text.replace(/\n\s*\*(?!\/)/g, ' ').replace(/\s+/g, ' ').trim()
/** Without line comments, which would swallow what follows once the text is on one line. */
const uncommented = (text: string) => text.replace(/(^|\s)\/\/.*$/gm, '$1')
const LONG = 160

/** Prints types and values, and collects the types of the library that they name. */
function reader(built: TS.Program) {
  const ts = loadTs()
  const checker = built.getTypeChecker()
  const printer = ts.createPrinter({ removeComments: false })
  const types = new Map<string, string>()
  const named = new Set<string>()
  const unread = new Set<string>()
  const print = (node: TS.Node) => oneLine(uncommented(printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile())))
  // The checker keeps the members of a union in the order in which it met them, so another file could change the text: they are sorted here.
  const last = (text: string) => (text === 'undefined' ? 2 : text === 'null' ? 1 : 0)
  const printed = (type: TS.Type, flags = ts.NodeBuilderFlags.NoTruncation): string => {
    const node = checker.typeToTypeNode(type, undefined, flags)
    if (!node) return checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation)
    const nowhere = ts.createSourceFile('type.ts', '', ts.ScriptTarget.ESNext)
    const textOf = (one: TS.Node) => oneLine(printer.printNode(ts.EmitHint.Unspecified, one, nowhere))
    const { transformed } = ts.transform(node, [
      (context) => (top) => {
        const visit = (one: TS.Node): TS.Node => {
          const inner = ts.visitEachChild(one, visit, context)
          if (!ts.isUnionTypeNode(inner)) return inner
          const members = inner.types.map((member) => ({ member, text: textOf(member) })).sort((a, b) => last(a.text) - last(b.text) || (a.text < b.text ? -1 : 1))
          return context.factory.createUnionTypeNode(members.map((one) => one.member))
        }
        return visit(top) as TS.TypeNode
      },
    ])
    return textOf(transformed[0]!)
  }

  const resolved = (node: TS.Node) => {
    const symbol = checker.getSymbolAtLocation(node)
    return symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  }

  /** A member that its source marks `@internal` is not part of the public API. */
  const isPublic = (node: TS.Node) => !ts.getJSDocTags(node).some((tag) => tag.tagName.text === 'internal')
  const members = (list: readonly TS.TypeElement[]) => `{ ${list.filter(isPublic).map(print).join(' ')} }`

  function collect(node: TS.Node, symbolOf: (name: TS.Identifier) => TS.Symbol | undefined = resolved) {
    walk(node, (one) => {
      const name = ts.isTypeReferenceNode(one) ? one.typeName : ts.isExpressionWithTypeArguments(one) ? one.expression : undefined
      if (!name || !ts.isIdentifier(name) || named.has(name.text)) return
      const symbol = symbolOf(name)
      const declaration = symbol?.declarations?.[0]
      if (!declaration) return void unread.add(`types.${name.text}`)
      if (!isLocal(declaration) || !(ts.isInterfaceDeclaration(declaration) || ts.isTypeAliasDeclaration(declaration))) return
      named.add(name.text)
      const title = `${name.text}${declaration.typeParameters ? `<${declaration.typeParameters.map((one) => one.name.text).join(', ')}>` : ''}`
      if (ts.isInterfaceDeclaration(declaration)) {
        const parents = declaration.heritageClauses?.map((clause) => print(clause).replace(/^extends /, '')).join(', ')
        types.set(title, `${parents ? `${parents} & ` : ''}${members(declaration.members)}`)
        collect(declaration)
      } else {
        // `(typeof SIZES)[number]` says nothing to a reader: the checker writes such a type out.
        const computed = /\b(typeof|keyof)\b/.test(declaration.type.getText())
        types.set(title, computed ? printed(checker.getTypeAtLocation(declaration.name), ts.NodeBuilderFlags.NoTruncation | ts.NodeBuilderFlags.InTypeAlias) : ts.isTypeLiteralNode(declaration.type) ? members(declaration.type.members) : print(declaration.type))
        if (!computed) collect(declaration.type)
      }
    })
  }

  return {
    ts,
    checker,
    types,
    unread,
    print,
    /** Whether a type names a parameter of the interface around it, so it means something only with its value. */
    takesParameter(node: TS.TypeNode): boolean {
      let found = false
      walk(node, (one) => {
        if (ts.isTypeReferenceNode(one) && ts.isIdentifier(one.typeName) && (resolved(one.typeName)?.flags ?? 0) & ts.SymbolFlags.TypeParameter) found = true
      })
      return found
    },
    /** A type as the source writes it. */
    written(node: TS.TypeNode): string {
      collect(node)
      return print(node).replace(/^\| /, '')
    },
    /** A type as the checker sees it; undefined for `any`, which says that something did not resolve as often as it says "anything". */
    seen(type: TS.Type): string | undefined {
      if (type.flags & ts.TypeFlags.Any) return undefined
      // The names in a printed type carry their symbols, so they are written out like those in the source.
      const node = checker.typeToTypeNode(type, undefined, ts.NodeBuilderFlags.NoTruncation)
      if (node) collect(node, (name) => (name as TS.Identifier & { symbol?: TS.Symbol }).symbol)
      return printed(type)
    },
    /** A default as the source writes it; the name of a constant is replaced by its value when that is short. */
    value(node: TS.Expression): string {
      if (ts.isIdentifier(node) && node.text !== 'undefined') {
        const declaration = resolved(node)?.declarations?.[0]
        if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer && isLocal(declaration)) {
          const text = print(declaration.initializer).replace(/ as const$/, '')
          if (text.length <= LONG) return text
        }
      }
      return print(node)
    },
    /** The text of `@deprecated`; an empty text when the tag stands alone. */
    deprecated(node: TS.Node | undefined): { deprecated?: string } {
      const tag = node && ts.getJSDocDeprecatedTag(node)
      return tag ? { deprecated: oneLine(ts.getTextOfJSDocComment(tag.comment) ?? '') } : {}
    },
    doc(node: TS.Node | undefined): string | undefined {
      const comment = node && ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc).at(-1)?.comment
      return comment ? oneLine(typeof comment === 'string' ? comment : (ts.getTextOfJSDocComment(comment) ?? '')) : undefined
    },
  }
}

/** Each argument of a call as `expression: type`; the expression alone where it says the value or the type was not read. */
function argumentsOf(nodes: readonly TS.Expression[], { ts, checker, print, seen }: Reader): string {
  const shown = nodes.map((node) => {
    const text = print(node)
    if (ts.isLiteralExpression(node) || /^(true|false|null|undefined)$/.test(text)) return text
    const type = seen(checker.getTypeAtLocation(node))
    if (!type) return text
    return ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) ? `${text.split('.').at(-1)}: ${type}` : type
  })
  return `(${shown.join(', ')})`
}

/** The text between a bracket and the one that closes it. */
function bracketed(text: string, open: number): string {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if ('([{'.includes(text[i]!)) depth++
    else if (')]}'.includes(text[i]!) && --depth === 0) return text.slice(open, i + 1)
  }
  return text.slice(open)
}

const RUNTIME: Record<string, string> = { String: 'string', Number: 'number', Boolean: 'boolean', Object: 'object', Array: 'array', Function: 'function', Symbol: 'symbol', null: 'any' }

function vueSignature(source: Source, api: Available, tools: Reader, built: TS.Program): Partial<Signature> {
  const { ts, checker, print, written, seen, value, doc, unread } = tools
  const file = source.file!
  const tree = built.getSourceFile(virtualName(file))!
  const text = read(file)
  const template = (text.includes('\n<template>') ? text.slice(text.indexOf('\n<template>')) : '').replace(/<!--[\s\S]*?-->/g, '')
  const props: Record<string, PropSignature> = {}
  const events: Record<string, EventSignature> = {}
  const slots: Record<string, SlotSignature> = {}
  const key = (node: TS.Node) => node.getText(tree).replace(/^['"]|['"]$/g, '')

  /** `String`, `[String, Number]` or `X as PropType<T>`. */
  const typeOf = (node: TS.Expression): string | undefined => {
    if (ts.isAsExpression(node)) {
      // `Array as () => Item[]` is the other way that Vue knows.
      if (ts.isFunctionTypeNode(node.type)) return written(node.type.type)
      const inner = ts.isTypeReferenceNode(node.type) && node.type.typeName.getText(tree) === 'PropType' ? node.type.typeArguments?.[0] : undefined
      return inner && written(inner)
    }
    if (ts.isArrayLiteralExpression(node)) {
      const all = node.elements.map(typeOf)
      return all.every(Boolean) ? all.join(' | ') : undefined
    }
    return RUNTIME[node.getText(tree)]
  }

  for (const { macro, argument, generic } of vueDeclarations(tree)) {
    if (macro === 'defineProps' && argument && ts.isObjectLiteralExpression(argument))
      for (const one of argument.properties) {
        if (!ts.isPropertyAssignment(one) || !api.props.includes(key(one.name))) continue
        const options = ts.isObjectLiteralExpression(one.initializer) ? one.initializer : undefined
        const option = (name: string) => options?.properties.find((entry): entry is TS.PropertyAssignment => ts.isPropertyAssignment(entry) && key(entry.name) === name)?.initializer
        const given = options ? option('type') : one.initializer
        const type = given && typeOf(given)
        const required = option('required')?.kind === ts.SyntaxKind.TrueKeyword
        let fallback = option('default')
        // `() => []` makes the default of an object or a list; for a prop that is a function it is the default itself.
        if (fallback && ts.isArrowFunction(fallback) && !fallback.parameters.length && !ts.isBlock(fallback.body) && !/\bFunction\b/.test(given?.getText(tree) ?? '')) {
          fallback = fallback.body
          while (ts.isParenthesizedExpression(fallback)) fallback = fallback.expression
        }
        const note = doc(one)
        props[key(one.name)] = { ...(type && { type }), ...(required && { required }), ...(fallback && { default: value(fallback) }), ...(note && { doc: note }), ...tools.deprecated(one) }
        if (!type) unread.add(`props.${key(one.name)}`)
      }
    if (macro === 'defineEmits' && generic && ts.isTypeLiteralNode(generic))
      for (const one of generic.members) {
        const name = eventOf(one) ?? (one.name && key(one.name))
        if (!name) continue
        const note = doc(one)
        const list = ts.isCallSignatureDeclaration(one)
          ? one.parameters.slice(1).map((parameter) => `${parameter.name.getText(tree)}${parameter.questionToken ? '?' : ''}: ${parameter.type ? written(parameter.type) : 'any'}`)
          : ts.isPropertySignature(one) && one.type && ts.isTupleTypeNode(one.type)
            ? one.type.elements.map((element) => (written(element), print(element)))
            : undefined
        if (list) events[name] = { type: `(${list.join(', ')}) => void`, ...(note && { doc: note }) }
      }
  }

  // Events that are declared by name only: the arguments at each place that raises them.
  const raised = new Map<string, Set<string>>()
  const add = (name: string, call: string) => raised.set(name, (raised.get(name) ?? new Set()).add(call))
  walk(tree, (node) => {
    if (!ts.isCallExpression(node) || node.expression.getText(tree) !== 'emit') return
    const [first, ...rest] = node.arguments
    if (first && ts.isStringLiteralLike(first)) add(first.text, argumentsOf(rest, tools))
  })
  for (const match of template.matchAll(/\$?\bemit\(/g)) {
    const call = oneLine(bracketed(template, match.index + match[0].length - 1))
    const [, name, rest] = call.match(/^\(\s*'([^']+)'\s*,?\s*([\s\S]*)\)$/) ?? []
    if (name) add(name, `(${rest})`)
  }
  for (const event of api.events) {
    if (events[event]) continue
    const calls = raised.get(event)
    if (calls) events[event] = { calls: [...calls].sort() }
    else unread.add(`events.${event}`)
  }

  // Slots: what `<slot name="x" :a="…">` binds. A slot that a render function draws hands over what is not read here.
  const drawn = new Map<string, Set<string> | null>()
  for (const [, attributes] of template.matchAll(/<slot\b((?:[^>"]|"[^"]*")*?)\/?>/g)) {
    const name = attributes!.match(/(?:^|\s)name="([^"]+)"/)?.[1] ?? 'default'
    const names = [...attributes!.matchAll(/(?:^|\s):([\w-]+)=/g)].map((one) => one[1]!).filter((one) => one !== 'name' && one !== 'key')
    const spread = attributes!.match(/v-bind="([^"]*)"/)?.[1]
    if (spread) {
      const literal = ts.createSourceFile('spread.ts', `(${spread})`, ts.ScriptTarget.ESNext, true).statements[0]
      const inner = literal && ts.isExpressionStatement(literal) && ts.isParenthesizedExpression(literal.expression) ? literal.expression.expression : undefined
      if (inner && ts.isObjectLiteralExpression(inner) && inner.properties.every((one) => one.name)) names.push(...inner.properties.map((one) => one.name!.getText()))
      else {
        drawn.set(name, null)
        continue
      }
    }
    const before = drawn.get(name)
    if (before !== null) drawn.set(name, new Set([...(before ?? []), ...names]))
  }
  for (const slot of api.slots) {
    const names = drawn.get(slot)
    if (names) slots[slot] = names.size ? { props: [...names] } : {}
    else unread.add(`slots.${slot}`)
  }

  const exposed: Record<string, string> = {}
  walk(tree, (node) => {
    if (!ts.isCallExpression(node) || node.expression.getText(tree) !== 'defineExpose') return
    const [argument] = node.arguments
    if (!argument || !ts.isObjectLiteralExpression(argument)) return void unread.add('exposed')
    for (const one of argument.properties) {
      if (!one.name) unread.add('exposed')
      else {
        const symbol = checker.getSymbolAtLocation(one.name)
        const type = symbol && seen(checker.getTypeOfSymbolAtLocation(symbol, one))
        if (type) exposed[key(one.name)] = type
        else unread.add(`exposed.${key(one.name)}`)
      }
    }
  })
  const models = api.events.flatMap<Model>((event) => {
    const prop = event.match(/^update:(.+)$/)?.[1]
    return prop && api.props.includes(prop) ? [{ prop, bind: prop === 'modelValue' ? 'v-model' : `v-model:${prop}`, event }] : []
  })
  return { props, events, slots, exposed, models }
}

function typedSignature(source: Source, api: Available, tools: Reader, built: TS.Program): Partial<Signature> {
  const { ts, checker, written, seen, value, doc, unread, takesParameter } = tools
  const { tree, taken, symbols, branches, declared } = typedProps(source, built)
  const signed = (name: string): PropSignature => {
    const found = symbols.filter((symbol) => symbol.name === name)
    const nodes = found.flatMap((symbol) => symbol.declarations ?? []).filter((node) => ts.isPropertySignature(node) || ts.isMethodSignature(node))
    const own = nodes.filter((node): node is TS.PropertySignature => ts.isPropertySignature(node) && Boolean(node.type) && isLocal(node))
    // The type as the library writes it; a native attribute is written by the types of the framework, and the checker prints it.
    const native = nodes.filter((node): node is TS.PropertySignature => ts.isPropertySignature(node) && Boolean(node.type) && !takesParameter(node.type!))
    const texts = own.length ? own.map((node) => written(node.type!)) : native.length ? native.map((node) => written(node.type!).replace(/ \| (undefined|null \| undefined)$/, '')) : found.flatMap((symbol) => seen(checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(symbol, tree))) ?? [])
    const type = [...new Set(texts)].join(' | ')
    const fallback = taken.get(name)
    const note = own.map(doc).find(Boolean)
    const required = found.length > 0 && found.length === branches && found.every((symbol) => !(symbol.flags & ts.SymbolFlags.Optional))
    return { ...(type && { type }), ...(required && { required }), ...(fallback && { default: value(fallback) }), ...(note && { doc: note }), ...tools.deprecated(own.find((node) => ts.getJSDocDeprecatedTag(node))) }
  }
  const pick = (names: string[], kind: string) =>
    Object.fromEntries(
      names.map((name) => {
        const one = signed(name)
        if (!one.type) unread.add(`${kind}.${name}`)
        return [name, one]
      }),
    )
  // Astro raises DOM events and its slots have no type: both are read as for plain HTML, or by name.
  const isAstro = source.adapter === 'astro'
  const slotNames = new Set(isAstro ? [] : api.slots)
  const exposed: Record<string, string> = {}
  walk(tree, (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === 'forwardRef') {
      const [render] = node.arguments
      const type = render && (ts.isFunctionExpression(render) || ts.isArrowFunction(render)) ? render.parameters[1]?.type : undefined
      if (type) exposed.ref = written(type)
    }
    if (ts.isCallExpression(node) && node.expression.getText(tree) === 'useImperativeHandle') unread.add('exposed')
  })
  const spelled = (name: string) => name.replace(/-/g, '').toLowerCase()
  const renamed = Object.fromEntries(
    api.missing.props.flatMap((prop) => {
      const own = [...symbols.map((symbol) => symbol.name), ...taken.keys()].find((name) => spelled(name) === spelled(prop))
      return own ? [[prop, own]] : []
    }),
  )
  const defaultOf = (prop: string) => `default${prop[0]!.toUpperCase()}${prop.slice(1)}`
  const slots: Record<string, SlotSignature> = isAstro ? Object.fromEntries(api.slots.map((slot) => [slot, {}])) : pick(api.slots, 'slots')
  return {
    doc: doc(declared),
    props: pick(api.props.filter((name) => !slotNames.has(name)), 'props'),
    events: isAstro ? domEvents(api, elementFiles(read(source.file!)), tools, built) : (pick(api.events, 'events') as Record<string, EventSignature>),
    slots,
    renamed,
    exposed: isAstro ? elementMembers(elementFiles(read(source.file!)), tools, built).exposed : exposed,
    models: [
      ...api.bindable.map((prop) => ({ prop, bind: `bind:${prop}` })),
      ...(source.adapter === 'react' ? api.props.filter((prop) => api.props.includes(defaultOf(prop))).map((prop) => ({ prop, uncontrolled: defaultOf(prop) })) : []),
    ],
  }
}

/** The places in a script that raise each event, as written. */
function domEvents(api: Available, files: string[], tools: Reader, built: TS.Program, view = ''): Record<string, EventSignature> {
  const { ts, print, unread } = tools
  const raised = new Map<string, Set<string>>()
  const add = (name: string, call: string) => raised.set(name, (raised.get(name) ?? new Set()).add(call))
  for (const file of files) {
    const tree = built.getSourceFile(virtualName(file))
    if (tree)
      walk(tree, (node) => {
        const [first] = (ts.isNewExpression(node) || ts.isCallExpression(node) ? node.arguments : undefined) ?? []
        if (!first || !ts.isStringLiteralLike(first)) return
        const called = (node as TS.CallExpression).expression.getText(tree)
        if ((ts.isNewExpression(node) && /^(Custom)?Event$/.test(called)) || (ts.isCallExpression(node) && /\$dispatch$/.test(called))) add(first.text, print(node))
      })
  }
  for (const match of view.matchAll(/(\$dispatch|new CustomEvent|new Event)\(/g)) {
    const call = oneLine(bracketed(view, match.index + match[0].length - 1))
    const name = call.match(/^\(\s*'([^']+)'/)?.[1]
    if (name) add(name, `${match[1]}${call}`)
  }
  const events: Record<string, EventSignature> = {}
  for (const event of api.events) {
    const calls = raised.get(event)
    if (calls) events[event] = { calls: [...calls].sort() }
    else unread.add(`events.${event}`)
  }
  return events
}

const LIFECYCLE = /^(connected|disconnected|attributeChanged|adopted)Callback$/

/** The public members of the custom elements, and the comment of their class. */
function elementMembers(files: string[], tools: Reader, built: TS.Program): { exposed: Record<string, string>; doc?: string } {
  const { ts, checker, seen, doc } = tools
  const exposed: Record<string, string> = {}
  const docs: string[] = []
  for (const file of files) {
    const tree = built.getSourceFile(virtualName(file))!
    walk(tree, (node) => {
      if (!ts.isClassDeclaration(node) || !node.name?.text.startsWith('Ispa')) return
      const note = doc(node)
      if (note) docs.push(note)
      for (const symbol of checker.getPropertiesOfType(checker.getTypeAtLocation(node))) {
        const member = symbol.declarations?.[0]
        if (!member || !isLocal(member) || !ts.isClassElement(member) || (member.name && ts.isPrivateIdentifier(member.name)) || LIFECYCLE.test(symbol.name)) continue
        if (ts.getCombinedModifierFlags(member) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static)) continue
        const type = seen(checker.getTypeOfSymbolAtLocation(symbol, node))
        if (type) exposed[symbol.name] = type
        else tools.unread.add(`exposed.${symbol.name}`)
      }
    })
  }
  return { exposed, ...(docs.length && { doc: docs.join(' ') }) }
}

function bladeSignature(source: Source, api: Available, tools: Reader, built: TS.Program): Partial<Signature> {
  const view = read(source.file!).replace(/\{\{--[\s\S]*?--\}\}/g, '')
  const props = Object.fromEntries([...(bladeProps(view) ?? [])].map(([name, value]) => [name, value === undefined ? {} : { default: oneLine(uncommented(value)) }]))
  // PHP gives the props no type, and what Alpine adds to the page is not a method of the component.
  if (api.props.length) tools.unread.add('props.type')
  tools.unread.add('exposed')
  const bound = /x-modelable(?:="|'\s*=>\s*')/.test(view)
  return {
    props,
    events: domEvents(api, api.sources.filter((file) => file.endsWith('.ts')), tools, built, view),
    slots: Object.fromEntries(api.slots.map((slot) => [slot, {}])),
    models: bound ? [{ bind: 'x-model' }] : [],
  }
}

function htmlSignature(api: Available, tools: Reader, built: TS.Program): Partial<Signature> {
  const scripts = api.sources.filter((file) => file.endsWith('.ts'))
  if (api.props.length) tools.unread.add('props.type')
  return { ...elementMembers(scripts, tools, built), events: domEvents(api, scripts, tools, built) }
}

/** What the source says to a developer who uses it wrongly: the text of each message it prints or throws. */
function messagesOf(files: string[]): Message[] {
  const seen = new Map<string, Message>()
  for (const file of files) {
    const text = read(file).replace(/\{\{--[\s\S]*?--\}\}/g, '')
    for (const [, method, , words] of text.matchAll(/(?:console\.(warn|error)|throw new \\?[\w\\]+)\(\s*(['"`])((?:\\.|(?!\2)[\s\S])+?)\2/g))
      seen.set(words!, { kind: (method as 'warn' | 'error' | undefined) ?? 'throw', text: words!, file })
  }
  return [...seen.values()]
}

const TOOLS = /^(vue|react|react-dom|svelte|astro)(\/|$)|^astro:|^node:/

/** The components and packages that the file itself imports; what those import in turn is not followed. */
function usesOf(source: Source): Signature['uses'] {
  const text = read(source.file!)
  if (source.adapter === 'html') return undefined
  if (source.adapter === 'blade') {
    const components = sorted([...text.replace(/\{\{--[\s\S]*?--\}\}/g, '').matchAll(/<x-ispa::([a-z-]+)/g)].map((one) => one[1]!)).filter((name) => name !== source.name)
    return components.length ? { components } : undefined
  }
  const from = [...text.matchAll(/^\s*import\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|\bimport\(['"]([^'"]+)['"]\)/gm)].map((one) => (one[1] ?? one[2])!)
  const components = sorted(from.flatMap((one) => one.match(/^\.\.?\/(?:components\/)?i-([a-z-]+?)(?:\.\w+)?$/)?.[1] ?? []))
  const packages = sorted(from.filter((one) => !one.startsWith('.') && !TOOLS.test(one)).map((one) => one.split('/').slice(0, one.startsWith('@') ? 2 : 1).join('/')))
  return components.length || packages.length ? { ...(components.length && { components }), ...(packages.length && { imports: packages }) } : undefined
}

const filled = (value: unknown) => value !== undefined && !(typeof value === 'object' && value !== null && Object.keys(value).length === 0)

/** Everything that could be read about the names of one component in one adapter; an empty part is left out. */
export function signatureOf(source: Source, api: Available, built: TS.Program): Signature {
  const tools = reader(built)
  const parts =
    source.adapter === 'vue' ? vueSignature(source, api, tools, built)
    : source.adapter === 'blade' ? bladeSignature(source, api, tools, built)
    : source.adapter === 'html' ? htmlSignature(api, tools, built)
    : typedSignature(source, api, tools, built)
  const byName = <T>(record: Record<string, T> | undefined) => record && Object.fromEntries(sorted(Object.keys(record)).map((name) => [name, record[name]!]))
  const all: Omit<Signature, 'not_read'> = {
    doc: parts.doc,
    props: byName(parts.props),
    events: byName(parts.events),
    slots: byName(parts.slots),
    exposed: byName(parts.exposed),
    models: parts.models,
    types: byName(Object.fromEntries(tools.types)),
    renamed: byName(parts.renamed),
    messages: messagesOf(api.sources.filter((file) => !file.endsWith('.html'))),
    uses: usesOf(source),
  }
  return { ...(Object.fromEntries(Object.entries(all).filter(([, value]) => filled(value))) as Omit<Signature, 'not_read'>), not_read: sorted(tools.unread) }
}
