// A machine-readable list of components: the contract front matter, joined with what the adapter packages hold on disk.
// Everything is read when the list is built, so it needs the workspace (the sibling packages and apps/docs), not the published package.
import { existsSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import type * as TS from 'typescript'
import { adapterApis, type Adapter as ApiAdapter, type AdapterApi, type Source } from './adapters.ts'
import { loadContract, type Contract } from './index.ts'
import { COMPONENT_GROUPS } from './registry-groups.ts'
import type { Signature } from './signatures.ts'
import { abs, find, read } from './workspace.ts'

export const REGISTRY_COMPONENTS = Object.values(COMPONENT_GROUPS).flat()


/** Whether the sibling packages are there: the published package is installed without them. */
export const inWorkspace = () => existsSync(abs('packages/vue/src/index.ts'))
const pascal = (name: string) => name.split('-').map((part) => part[0]!.toUpperCase() + part.slice(1)).join('')

type Export = { name: string; file: string }
type Provided = { export: string; file: string }

export type RegistryEntry = {
  name: string
  summary: string
  contract: string
  props: Contract['api']['props']
  events: string[]
  slots: string[]
  keyboard: Contract['keyboard']
  availability: {
    vue: Provided | null
    react: Provided | null
    svelte: Provided | null
    html: { tag: string | null; class: string | null; file: string } | null
    astro: Provided | null
    blade: { tag: string; file: string } | null
  }
  /** `props`, `events` and `slots` above are the contract's (Vue) names; these are each adapter's own. */
  adapters: Record<Adapter, AdapterApi>
  /** What those names mean: types, defaults, event signatures. Null where the adapter has no such component. */
  signatures: Record<Adapter, Signature | null>
  /** What the script of plain HTML does for the class of the component, where it has no tag of its own or beside its tag. */
  html_script: { does: string; source: string }[]
  exports: { vue: PackageExport[]; react: PackageExport[] }
  dependencies: { adapter: string | null; needs: string; source: string }[]
  related_components: string[]
  deprecated: { prop: string; value?: unknown; replacement: string; since?: string }[]
  verification: {
    unit_tests: Record<Adapter, { file: string; match: 'name' | 'reference' }[]>
    gate_examples: string[]
  }
}

type Adapter = keyof RegistryEntry['availability']
type PackageExport = { name: string; kind: 'component' | 'function' | 'object'; members?: string[]; unverified?: boolean }

/** The value exports of an entry module, `export * from` included. Type exports are left out. */
function entryExports(entry: string): Export[] {
  const source = read(entry)
  const resolve = (from: string) => {
    const base = path.posix.join(path.posix.dirname(entry), from)
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((file) => /\.\w+$/.test(file) && existsSync(abs(file)))!
  }
  const out: Export[] = []
  for (const [, from] of source.matchAll(/^export \* from '(\.[^']+)'/gm)) out.push(...entryExports(resolve(from!)))
  for (const [, names, from] of source.matchAll(/^export \{([^}]*)\} from '(\.[^']+)'/gm)) {
    const file = resolve(from!)
    for (const item of names!.split(',').map((part) => part.trim())) {
      if (item && !item.startsWith('type ')) out.push({ name: item.split(/\s+as\s+/).at(-1)!, file })
    }
  }
  return out
}

/** Whether a script of a package belongs to a component: `toast.ts`, `use-form.ts`, or a file of its folder such as `charts/`. */
const belongsTo = (file: string, name: string) => new RegExp(`/src/(?:use-)?${name}(?:s/[^/]+)?\\.ts$`).test(file)

/** What the Alpine plugin gives a page by name, beside the views: `$ispaToast`, `x-ispa-confirm`. Each belongs to the script it comes from. */
function alpineNames(): Export[] {
  const ts = createRequire(import.meta.url)('typescript') as typeof TS
  const file = 'packages/alpine/src/index.ts'
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.ESNext, true)
  const from = new Map<string, string>()
  const constants = new Map<string, TS.Node>()
  const names = (node: TS.Node): string[] => (ts.isIdentifier(node) ? [node.text] : node.getChildren(tree).flatMap(names))
  for (const one of tree.statements) {
    if (ts.isImportDeclaration(one) && one.importClause?.namedBindings) for (const name of names(one.importClause.namedBindings)) from.set(name, `packages/alpine/src/${(one.moduleSpecifier as TS.StringLiteral).text.slice(2)}`)
    if (ts.isVariableStatement(one)) for (const item of one.declarationList.declarations) if (item.initializer) constants.set(item.name.getText(tree), item.initializer)
  }
  const out: Export[] = []
  const visit = (node: TS.Node) => {
    if (ts.isCallExpression(node) && /^Alpine\.(magic|directive)$/.test(node.expression.getText(tree))) {
      const [name, value] = node.arguments
      const used = names(value!)
      const source = [...used, ...used.flatMap((one) => (constants.has(one) ? names(constants.get(one)!) : []))].map((one) => from.get(one)).find(Boolean)
      if (source) out.push({ name: `${node.expression.getText(tree).endsWith('magic') ? '$' : 'x-'}${(name as TS.StringLiteral).text}`, file: source })
    }
    node.forEachChild(visit)
  }
  visit(tree)
  return out
}

/** A component, a function, or an object of functions with the names it holds. */
function described({ name, file }: Export): PackageExport {
  if (/\.(?:vue|tsx)$/.test(file)) return { name, kind: 'component' }
  const ts = createRequire(import.meta.url)('typescript') as typeof TS
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.ESNext, true)
  for (const statement of tree.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) return { name, kind: 'function' }
    if (!ts.isVariableStatement(statement)) continue
    const value = statement.declarationList.declarations.find((one) => one.name.getText(tree) === name)?.initializer
    if (!value) continue
    if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) return { name, kind: 'function' }
    if (ts.isObjectLiteralExpression(value)) {
      const members = value.properties.flatMap((one) => (one.name ? [one.name.getText(tree)] : []))
      return { name, kind: 'object', members, ...(members.length < value.properties.length && { unverified: true }) }
    }
  }
  return { name, kind: 'function', unverified: true }
}

function htmlProvider(name: string, dependsOn: string[]): RegistryEntry['availability']['html'] {
  const tags = new Set([...read('packages/html/src/index.ts').matchAll(/^\s*'(ispa-[a-z-]+)':/gm)].map((match) => match[1]!))
  const own = `ispa-${name}`
  const usesClass = new RegExp(`class="(?:[^"]*\\s)?${own}(?=[\\s"])`)
  const usesTag = new RegExp(`<${own}(?=[\\s>])`)
  const demo = (id: string) => `packages/html/demo/${id}.html`
  // The sample named after the component, then its variants, those of what it depends on, then any other.
  const samples = [demo(name), ...find(`packages/html/demo/${name}-*.html`), ...dependsOn.map(demo), ...find('packages/html/demo/*.html')].filter((sample) =>
    existsSync(abs(sample)),
  )
  // A component with a custom element of its own is shown by a sample that uses it.
  const file = (tags.has(own) ? samples.find((sample) => usesTag.test(read(sample))) : undefined) ?? samples.find((sample) => usesClass.test(read(sample)) || usesTag.test(read(sample)))
  if (!file) return null
  const page = read(file)
  // A custom element of another name belongs to the component when it has the component's class itself, or directly wraps it in the
  // component's own sample.
  const wrapper =
    page.match(new RegExp(`<(ispa-[a-z-]+)\\b[^>]*?${usesClass.source}`))?.[1] ??
    (file === demo(name)
      ? page.match(new RegExp(`<(ispa-[a-z-]+)\\b[^>]*>\\s*<[a-z][a-z0-9-]*\\b[^>]*?${usesClass.source}`))?.[1]
      : undefined)
  const tag = tags.has(own) ? own : wrapper && tags.has(wrapper) ? wrapper : null
  return { tag, class: usesClass.test(page) ? own : null, file }
}

/** The "Needs:" part of the first comment of a component file. */
function needs(file: string): string | null {
  const comment = read(file).match(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\{\{--[\s\S]*?--\}\}/)?.[0]
  // It goes on until the next part, such as "Docs:", or the end of the comment.
  const part = comment?.match(/^\s*(?:\*\s*)?Needs:\s*([\s\S]+?)\s*(?=\n\s*(?:\*\s*)?(?:[A-Z][\w ]*:|\*?\/|-->|--\}\})|\n\s*\*?\s*\n)/m)?.[1]
  const line = part?.replace(/\s*\n\s*(?:\*\s*)?/g, ' ').replace(/\.$/, '')
  return line && line !== 'none' ? line : null
}

function unitTests(adapter: Adapter, name: string): RegistryEntry['verification']['unit_tests'][Adapter] {
  const exported = `I${pascal(name)}`
  const references: Record<Adapter, RegExp> = {
    vue: new RegExp(`\\b${exported}\\b|<i-${name}(?![-\\w])|/i-${name}\\.vue`),
    react: new RegExp(`\\b${exported}\\b|/i-${name}(?![-\\w])`),
    svelte: new RegExp(`\\b${exported}\\b|/i-${name}\\.svelte`),
    astro: new RegExp(`\\b${exported}\\b|/i-${name}\\.astro`),
    html: new RegExp(`(?<![-\\w])ispa-${name}(?![-\\w])|\\bIspa${pascal(name)}\\b`),
    blade: new RegExp(`<x-ispa::${name}(?![-\\w.])`),
  }
  const files = find(adapter === 'blade' ? 'packages/blade/tests/**/*Test.php' : `packages/${adapter}/test/**/*.test.{ts,tsx}`)
  return files.flatMap<RegistryEntry['verification']['unit_tests'][Adapter][number]>((file) => {
    const stem = path.posix.basename(file).replace(/(\.svelte)?\.test\.tsx?$|Test\.php$/, '')
    const named = adapter === 'blade' ? stem === pascal(name) : stem === name || stem === `i-${name}`
    if (named) return [{ file, match: 'name' }]
    return references[adapter].test(read(file)) ? [{ file, match: 'reference' }] : []
  })
}

function entry(name: string): Omit<RegistryEntry, 'adapters' | 'signatures' | 'html_script'> {
  const contract = loadContract(name)
  const contractFile = `packages/contracts/components/${name}.md`
  const component = `I${pascal(name)}`
  const provided = (index: string): Provided | null => {
    const found = entryExports(index).find((item) => item.name === component)
    return found ? { export: found.name, file: found.file } : null
  }
  const exportsOf = (index: string) =>
    entryExports(index)
      .filter((item) => item.name === component || item.name === pascal(name) || belongsTo(item.file, name))
      .map(described)
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  const bladeFile = `packages/blade/resources/views/components/${name}.blade.php`
  const bladePrefix = read('packages/blade/src/ElementServiceProvider.php').match(/anonymousComponentPath\([^,]+,\s*'([^']+)'\)/)![1]!
  const availability: RegistryEntry['availability'] = {
    vue: provided('packages/vue/src/index.ts'),
    react: provided('packages/react/src/index.ts'),
    svelte: provided('packages/svelte/src/index.ts'),
    html: htmlProvider(name, contract.depends_on),
    astro: provided('packages/astro/src/index.ts'),
    blade: existsSync(abs(bladeFile)) ? { tag: `x-${bladePrefix}::${name}`, file: bladeFile } : null,
  }
  const adapters = Object.keys(availability) as Adapter[]

  const dependencies: RegistryEntry['dependencies'] = []
  if (contract.depends_on.length) dependencies.push({ adapter: null, needs: contract.depends_on.join(', '), source: contractFile })
  for (const adapter of adapters) {
    const file = availability[adapter]?.file
    const line = file ? needs(file) : null
    // A header rendered from the contract repeats its line; only what an adapter adds is listed.
    if (file && line && line !== contract.depends_on.join(', ')) dependencies.push({ adapter, needs: line, source: file })
  }

  return {
    name,
    summary: contract.summary,
    contract: contractFile,
    props: contract.api.props,
    events: contract.api.events,
    slots: contract.api.slots,
    keyboard: contract.keyboard,
    availability,
    exports: {
      vue: exportsOf('packages/vue/src/index.ts'),
      react: exportsOf('packages/react/src/index.ts'),
    },
    dependencies,
    related_components: contract.depends_on,
    deprecated: [
      ...(contract.deprecated ?? []),
      ...Object.entries(contract.api.props).flatMap(([prop, spec]) => (spec.deprecated_alias ? [{ prop: spec.deprecated_alias, replacement: prop }] : [])),
    ],
    verification: {
      unit_tests: Object.fromEntries(adapters.map((adapter) => [adapter, unitTests(adapter, name)])) as RegistryEntry['verification']['unit_tests'],
      gate_examples: find(`apps/docs/src/examples/${name}/*.gate.ts`),
    },
  }
}

export function buildRegistry(names: string[] = REGISTRY_COMPONENTS): { components: RegistryEntry[] } {
  const entries = names.map(entry)
  const vueExports = entryExports('packages/vue/src/index.ts')
  const reactExports = entryExports('packages/react/src/index.ts')
  const alpine = alpineNames()
  const beside = (adapter: ApiAdapter, name: string) => (adapter === 'vue' ? vueExports : adapter === 'react' ? reactExports : adapter === 'blade' ? alpine : []).filter((one) => belongsTo(one.file, name))
  const sources = entries.flatMap(({ name, availability }) =>
    (Object.keys(availability) as ApiAdapter[]).map<Source>((adapter) => ({
      adapter,
      name,
      file: availability[adapter]?.file ?? null,
      functions: beside(adapter, name),
      tag: adapter === 'html' ? availability.html?.tag : null,
      absent: adapter === 'html' ? 'no sample in packages/html/demo' : adapter === 'blade' ? `no packages/blade view ${name}.blade.php${beside('blade', name).length ? `; the Alpine plugin has ${beside('blade', name).map((one) => one.name).join(', ')}` : ''}` : `packages/${adapter}/src/index.ts exports no I${pascal(name)}`,
    })),
  )
  const apis = adapterApis(sources, new Map(names.map((name) => [name, loadContract(name)])))
  const of = <K extends 'api' | 'signature' | 'script'>(name: string, part: K) =>
    Object.fromEntries(sources.flatMap((source, i) => (source.name === name ? [[source.adapter, apis[i]![part]]] : []))) as Record<Adapter, (typeof apis)[number][K]>
  return { components: entries.map(({ exports, ...rest }) => ({ ...rest, adapters: of(rest.name, 'api'), signatures: of(rest.name, 'signature'), html_script: of(rest.name, 'script').html ?? [], exports })) }
}
