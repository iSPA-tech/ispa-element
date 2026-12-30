// The types that an entry writes out, compared by the TypeScript compiler with those of the packed package. The text of the entry is
// compiled as it stands, in a file of its own beside the package: what does not compile there, or is another type, is found, whoever wrote it.
import { existsSync, globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const pascal = (id) => id.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')
const plain = (title) => title.replace(/<.*/, '')
/** Where a name that an entry uses and does not write out can come from, the first that has it. The browser's own names come before those of Vue. */
const PLACES = { vue: ['', 'vue', 'dayjs', '@ispa-tech/element-core'], react: ['react', '', '@ispa-tech/element-core'], svelte: ['svelte', '', 'svelte/elements', '@ispa-tech/element-core'], astro: ['astro/types', '', '@ispa-tech/element-core'] }

export const TYPED = ['vue', 'react', 'svelte', 'astro']
const OPTIONS = { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ESNext, customConditions: ['svelte'], strict: true, skipLibCheck: true, noEmit: true, types: [], allowImportingTsExtensions: true }

/** The declarations without the members marked `@internal`, as `stripInternal` of the compiler would leave them: they are no part of the public API. */
function withoutInternal(text) {
  if (!text.includes('@internal')) return text
  const cuts = []
  const visit = (node) => {
    if ((ts.isTypeElement(node) || ts.isPropertyAssignment(node)) && ts.getJSDocTags(node).some((tag) => tag.tagName.text === 'internal')) cuts.push([node.pos, node.end])
    else node.forEachChild(visit)
  }
  visit(ts.createSourceFile('declarations.d.ts', text, ts.ScriptTarget.ESNext, true))
  return cuts.reverse().reduce((left, [from, to]) => left.slice(0, from) + left.slice(to), text)
}

/** The code between the fences of a packed Astro component. */
export const frontmatter = (file) => readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''

/** An Astro package ships its components as they are written. The compiler gets the code of each as a module that takes its `Props`. */
function astroModules(folder) {
  const dir = path.join(folder, 'node_modules/@ispa-tech/element-astro/src')
  return new Map(globSync('**/*.astro', { cwd: dir }).map((file) => {
    const code = frontmatter(path.join(dir, file))
    return [path.join(dir, `${file}.ts`), `${code}\nexport default (_props: ${/\b(?:interface|type) Props\b/.test(code) ? 'Props' : '{}'}): null => null\n`]
  }))
}

/** What stays the same for every entry: the names that each place has. One program is handed on, so that a second look costs little. */
export function typeTools(folder) {
  const cache = new Map()
  let last
  const astro = astroModules(folder)
  const compile = (asked) => {
    const files = new Map([...astro, ...asked])
    const host = ts.createCompilerHost(OPTIONS, true)
    const { getSourceFile, fileExists, readFile } = host
    host.fileExists = (file) => files.has(file) || fileExists(file)
    host.readFile = (file) => files.get(file) ?? readFile(file)
    host.getSourceFile = (file, ...rest) => {
      if (files.has(file)) return ts.createSourceFile(file, files.get(file), ts.ScriptTarget.ESNext, true)
      if (!cache.has(file)) cache.set(file, /\/element-[a-z]+\/dist\/.*\.d\.ts$/.test(file) ? ts.createSourceFile(file, withoutInternal(readFile(file)), ts.ScriptTarget.ESNext, true) : getSourceFile(file, ...rest))
      return cache.get(file)
    }
    last = ts.createProgram([...asked.keys()], OPTIONS, host, last)
    return last
  }
  const probe = path.join(folder, 'registry-places.ts')
  const places = [...new Set(Object.values(PLACES).flat())].filter(Boolean)
  const program = compile(new Map([[probe, places.map((place, i) => `import * as p${i} from '${place}'\nexport { p${i} }`).join('\n')]]))
  const checker = program.getTypeChecker()
  const tree = program.getSourceFile(probe)
  const names = Object.fromEntries(tree.statements.filter(ts.isImportDeclaration).map((one) => {
    const symbol = checker.getSymbolAtLocation(one.moduleSpecifier)
    return [one.moduleSpecifier.text, new Set(symbol ? checker.getExportsOfModule(symbol).filter((item) => (item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item).flags & ts.SymbolFlags.Type).map((item) => item.name) : [])]
  }))
  names[''] = new Set(checker.getSymbolsInScope(tree, ts.SymbolFlags.Type).map((one) => one.name))
  const types = Object.fromEntries(TYPED.map((adapter) => [adapter, path.join(folder, `node_modules/@ispa-tech/element-${adapter}/${adapter === 'astro' ? 'src/index.ts' : 'dist/index.d.ts'}`)]))
  for (const file of Object.values(types)) if (!existsSync(file)) throw new Error(`${file} is not there`)
  return { folder, compile, names }
}

/** The import lines for the names that the texts use and the entry does not write out. */
function borrowed(texts, own, adapter, names) {
  const lines = new Map()
  const tree = ts.createSourceFile('texts.ts', texts.map((text, i) => `type T${i} = ${text}`).join('\n'), ts.ScriptTarget.ESNext, true)
  const visit = (node) => {
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) && !own.has(node.typeName.text)) {
      const place = PLACES[adapter].find((one) => names[one]?.has(node.typeName.text))
      if (place) lines.set(node.typeName.text, place)
    }
    node.forEachChild(visit)
  }
  visit(tree)
  return [...lines].map(([name, place]) => `import type { ${name} } from '${place}'`)
}

const PRELUDE = `
type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? ((<T>() => T extends B ? 1 : 2) extends (<T>() => T extends A ? 1 : 2) ? true : false) : false
// An interface that extends another, and the same written as an intersection.
type Flat<T> = T extends (...args: any) => any ? T : T extends object ? { [K in keyof T]: T[K] } : T
type Has<P, K extends string> = P extends unknown ? (K extends keyof P ? P[K] : never) : never
type Handed<F> = F extends (...args: infer A) => any ? A : never
`

/**
 * Compares the entries. For each: `facts` is `{ '<group>.<name>': true | false | null }`, null where nothing can be said (the text does not
 * compile apart from its file, or the declarations of the package say `any`); `required`, `deprecated`, `exports`, `bindings` and `slots` are
 * what the declarations say themselves.
 */
export function compareTypes(details, { folder, compile, names }) {
  const files = new Map()
  const asked = new Map()
  for (const [where, one] of Object.entries(details)) {
    const [adapter, name] = where.split('/')
    if (one.status === 'missing' || !TYPED.includes(adapter)) continue
    const { signatures } = one
    const own = new Map(Object.entries(signatures.types ?? {}).map(([title, text]) => [plain(title), { title, text }]))
    const questions = []
    // `A` is what the package declares, `B` is the text of the entry.
    const ask = (group, key, text, declared, shape = 'plain') => questions.push({ group, key, text, declared, shape })
    const props = adapter === 'vue' ? `Component$['$props']` : 'Component$'
    for (const [event, { type }] of Object.entries(signatures.events ?? {})) if (type && adapter !== 'astro') ask('event_signatures', event, type, `Has<${props}, ${JSON.stringify(adapter === 'vue' ? `on${event[0].toUpperCase()}${event.slice(1)}` : event)}>`, adapter === 'vue' ? 'arguments' : 'plain')
    if (adapter !== 'vue' && adapter !== 'astro') for (const [slot, { type }] of Object.entries(signatures.slots ?? {})) if (type) ask('slot_signatures', slot, type, `Has<${props}, ${JSON.stringify(slot)}>`)
    for (const [prop, { type }] of Object.entries(signatures.props ?? {})) if (type) ask('prop_types', prop, type, `Has<${props}, ${JSON.stringify(prop)}>`)
    for (const [member, type] of Object.entries(adapter === 'astro' ? {} : (signatures.exposed ?? {}))) ask('exposed', member, type, adapter === 'vue' ? `Component$[${JSON.stringify(member)}]` : 'Handle$')
    for (const [type, given] of Object.entries(signatures.importable ?? {})) if (given === true && own.get(type)?.title === type) ask('importable', type, type, `All.${type}`)
    const texts = [...[...own.values()].map((item) => item.text), ...questions.map((item) => item.text)]
    const file = path.join(folder, `registry-${adapter}-${name}.ts`)
    files.set(file, [
      `import type * as All from '@ispa-tech/element-${adapter}'`,
      ...(adapter === 'vue' || adapter === 'astro' ? [] : [`import type { ComponentProps${adapter === 'svelte' ? ', Component as Made$' : ''} } from '${adapter}'`]),
      ...borrowed(texts, own, adapter, names),
      PRELUDE,
      // The names end in `$`, so that none is one that an entry uses, such as `Component` of Vue.
      `export type Component$ = ${adapter === 'vue' ? `InstanceType<typeof All.I${pascal(name)}>` : adapter === 'astro' ? `Parameters<typeof All.I${pascal(name)}>[0]` : `ComponentProps<typeof All.I${pascal(name)}>`}`,
      ...(adapter === 'react' ? ['type Handle$ = Component$ extends { ref?: infer R } ? R : never'] : []),
      ...(adapter === 'svelte' ? [`export type Bindings$ = typeof All.I${pascal(name)} extends Made$<any, any, infer B> ? B : never`] : []),
      ...[...own.values()].map(({ title, text }) => `type ${title} = ${text}`),
      ...questions.flatMap(({ text, declared, shape }, i) => [`export type B${i} = NonNullable<${text}>`, `export type A${i} = NonNullable<${declared}>`, `export type S${i} = ${shape === 'arguments' ? `Same<Handed<A${i}>, Handed<B${i}>>` : `true extends Same<A${i}, B${i}> | Same<Flat<A${i}>, Flat<B${i}>> ? true : false`}`]),
      'export {}',
    ].join('\n'))
    asked.set(where, { file, questions })
  }
  const program = compile(files)
  const checker = program.getTypeChecker()
  const out = {}
  for (const [where, { file, questions }] of asked) {
    const [adapter] = where.split('/')
    const tree = program.getSourceFile(file)
    const alias = new Map(tree.statements.filter(ts.isTypeAliasDeclaration).map((one) => [one.name.text, one]))
    const typeOf = (name) => checker.getTypeAtLocation(alias.get(name).name)
    // The lines that do not compile, and the types that name one of them.
    const broken = new Set()
    for (const { start = 0 } of program.getSemanticDiagnostics(tree)) for (const [name, node] of alias) if (start >= node.pos && start < node.end) broken.add(name)
    const names = (node, found = new Set()) => (ts.isIdentifier(node) && found.add(node.text), node.forEachChild((child) => void names(child, found)), found)
    for (let more = true; more; ) {
      more = false
      for (const [name, node] of alias) if (!broken.has(name) && [...names(node.type)].some((one) => broken.has(one))) more = Boolean(broken.add(name))
    }
    const loose = (type) => Boolean(type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Never | ts.TypeFlags.Unknown))
    const facts = {}
    const shown = {}
    questions.forEach(({ group, key, shape }, i) => {
      const [declared, said] = [typeOf(`A${i}`), typeOf(`B${i}`)]
      const text = (type) => checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias)
      const open = broken.has(`B${i}`) || loose(declared) || (shape === 'arguments' && text(declared) === '(...args: any[]) => any')
      facts[`${group}.${key}`] = open ? null : text(typeOf(`S${i}`)) === 'true'
      if (!open && !facts[`${group}.${key}`]) shown[`${group}.${key}`] = `${text(said)}, the package has ${text(declared)}`
      if (broken.has(`B${i}`)) shown[`${group}.${key}`] = 'does not compile alone'
    })
    const component = typeOf('Component$')
    const inner = adapter === 'vue' ? checker.getTypeOfSymbolAtLocation(component.getProperty('$props'), tree) : component
    const branches = inner.isUnion() ? inner.types : [inner]
    const symbols = branches.map((one) => new Map(checker.getPropertiesOfType(one).map((item) => [item.name, item])))
    const every = new Set(symbols.flatMap((one) => [...one.keys()]))
    const slots = adapter === 'vue' && component.getProperty('$slots') ? checker.getTypeOfSymbolAtLocation(component.getProperty('$slots'), tree) : null
    const all = checker.getSymbolAtLocation(tree.statements[0].moduleSpecifier)
    out[where] = {
      facts, shown,
      required: [...every].filter((name) => symbols.every((one) => one.has(name) && !(one.get(name).flags & ts.SymbolFlags.Optional))),
      deprecated: Object.fromEntries([...every].flatMap((name) => symbols.flatMap((one) => one.get(name)?.getJsDocTags(checker) ?? []).filter((tag) => tag.name === 'deprecated').map((tag) => [name, ts.displayPartsToString(tag.text)]))),
      names: every,
      /** The props that the package itself declares, without those of the native element. */
      own: new Set([...every].filter((name) => symbols.some((one) => one.get(name)?.declarations?.some((node) => node.getSourceFile().fileName.includes(`element-${adapter}/`))))),
      exports: new Set(checker.getExportsOfModule(all).map((one) => one.name)),
      bindings: adapter === 'svelte' ? ((type) => (type.isUnion() ? type.types : [type]).filter((one) => one.isStringLiteral()).map((one) => one.value))(typeOf('Bindings$')).filter(Boolean) : null,
      /** What each slot hands over, by name; null where the type says `any`. */
      slots: slots && Object.fromEntries(checker.getPropertiesOfType(slots).map((slot) => {
        const [call] = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(slot, tree)).getCallSignatures()
        const given = call?.parameters[0] && checker.getTypeOfSymbolAtLocation(call.parameters[0], tree)
        return [slot.name, given && loose(given) ? null : given ? checker.getPropertiesOfType(given).map((one) => one.name) : []]
      })),
    }
  }
  return out
}
