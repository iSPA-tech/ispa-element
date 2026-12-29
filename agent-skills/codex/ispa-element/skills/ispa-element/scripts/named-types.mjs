// Named types: what a signature refers to, where a type is declared and whether the package exports it. Reads only.
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { findUp, textOf } from './paths.mjs'

/** Up to this length `show` prints a type; above it the name, the length and the command are printed. */
export const SHORT = 200
/** What one answer prints of the types that a type refers to. The type that was asked for is always printed. */
export const BUDGET = 4000

// Names that TypeScript, the browser or a type parameter brings. A reference to one of these is not a missing type.
const BUILT_IN = new Set(('Array ReadonlyArray Record Partial Required Readonly Pick Omit Exclude Extract NonNullable Parameters ReturnType InstanceType Awaited Promise Date Map Set RegExp Error ' +
  'Function Object String Number Boolean Symbol Iterable File Blob FileList FormData URL Element Node Event Intl JSON').split(' '))
const isBuiltIn = (name) => BUILT_IN.has(name) || /^(HTML|SVG)\w*Element$|Event$|^Intl\b/.test(name)

/** `ITableColumn<Row>` is found as `ITableColumn`. */
export const baseName = (key) => key.replace(/<.*$/s, '').trim()

/** The code of a signature: without comments and strings, where a word is not a reference. */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, ' ')
const words = (text) => new Set(code(text).match(/(?<![\w$.])[A-Za-z_$][\w$]*(?!\s*\??:)/g) ?? [])

/** The keys of `types` that these signatures name, in the order of the registry. */
export function namedIn(types, texts) {
  const used = words(texts.filter(Boolean).join('\n'))
  return Object.keys(types).filter((key) => used.has(baseName(key)))
}

/** The given types and all that they refer to, each once, so that a type that names itself ends. */
export function closure(types, keys) {
  const seen = [...keys]
  for (const key of seen) for (const next of namedIn(types, [types[key]])) if (!seen.includes(next)) seen.push(next)
  return seen
}

/** Names that these types use and the registry does not hold. A parameter (`Row` in `ITableColumn<Row>`) is not one. */
export function outside(types, keys, texts = []) {
  const own = new Set(Object.keys(types).map(baseName))
  const parameters = new Set(keys.flatMap((key) => key.match(/<(.*)>$/s)?.[1].split(',').map((p) => p.trim().split(/\s/)[0]) ?? []))
  const used = words([...texts, ...keys.map((key) => types[key])].filter(Boolean).join('\n'))
  return [...used].filter((name) => /^[A-Z]\w+/.test(name) && !own.has(name) && !parameters.has(name) && !isBuiltIn(name))
}

export const typeLine = (key, text) => `  ${/^(export )?(type|interface) /.test(text) ? text : `${key} = ${text}`}`

/** Prints whole types until the budget is used, and says which ones it left out. The first `asked` ones are always printed. */
export function printTypes(types, keys, { all = false, asked = 1, how }) {
  const lines = []
  const cut = []
  let size = 0
  for (const [i, key] of keys.entries()) {
    const line = typeLine(key, types[key])
    if (!all && i >= asked && (cut.length || size + line.length > BUDGET)) cut.push(key)
    else { lines.push(line); size += line.length }
  }
  if (cut.length) lines.push(`cut at ${BUDGET} characters (--all prints everything): ${cut.map((key) => sized(types, key)).join(', ')}. Print one with ${how}`)
  return lines
}

export const sized = (types, key) => `${baseName(key)} (${types[key].length} characters)`

const declarationFiles = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  (e.isDirectory() ? (e.name === 'node_modules' ? [] : declarationFiles(join(dir, e.name))) : /\.(d\.ts|astro)$/.test(e.name) ? [join(dir, e.name)] : [])) : [])

const escaped = (name) => name.replace(/[$]/g, '\\$&')

/** The folders that can declare a type of an adapter: its own, and those of the library packages it uses. pnpm puts these beside the adapter only. */
function folders(proj, adapter) {
  const own = proj.installed[adapter]?.dir
  const beside = (name) => own && findUp(realpathSync(own), join('node_modules', '@ispa-tech', name, 'package.json'))
  const uses = ['element-core', 'element-html'].map((name) => proj.npmDir(`@ispa-tech/${name}`) ?? (beside(name) ? dirname(beside(name)) : null))
  return [own, ...uses].filter(Boolean).flatMap((dir) => [join(dir, 'dist'), ...(adapter === 'astro' ? [join(dir, 'src')] : [])])
}

/** The declaration of a type in the installed packages: the file and its text, or null. */
export function declared(proj, adapter, name) {
  const start = new RegExp(`^[ \\t]*(?:export )?(?:declare )?(?:type|interface) ${escaped(name)}\\b(?!\\s*,|\\s*\\})`, 'm')
  for (const dir of folders(proj, adapter)) for (const file of declarationFiles(dir)) {
    const text = textOf(file)
    const at = text.search(start)
    if (at < 0) continue
    // Up to the end of the statement: the first `;` or closing brace at depth 0.
    const rest = text.slice(at)
    const isInterface = /^[ \t]*(?:export )?(?:declare )?interface/.test(rest)
    let depth = 0
    for (const m of rest.matchAll(/\/\*[\s\S]*?\*\/|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[{}()[\];]/g)) {
      const c = m[0]
      if ('{(['.includes(c)) depth++
      else if ('})]'.includes(c)) { if (--depth === 0 && c === '}' && isInterface) return { file, text: rest.slice(0, m.index + 1) } }
      else if (c === ';' && depth === 0) return { file, text: rest.slice(0, m.index + 1) }
    }
    return { file, text: rest.split(/\n\s*\n/)[0] }
  }
  return null
}

/** Where a name that the registry does not hold comes from, as the import lines of the installed declarations say it. */
export function origin(proj, adapter, name) {
  const line = new RegExp(`import (?:type )?\\{[^}]*\\b${escaped(name)}\\b[^}]*\\} from ['"]([^'".][^'"]*)['"]`)
  for (const dir of folders(proj, adapter)) for (const file of declarationFiles(dir)) {
    const from = textOf(file).match(line)?.[1]
    if (from && !from.startsWith('@ispa-tech/')) return from
  }
  return null
}

/** The names that the entry file of a package exports, through its own `export *` lines too. Null when one of them cannot be followed. */
export function exportsOf(dir, adapter) {
  const names = new Set()
  const seen = new Set()
  const read = (file) => {
    if (seen.has(file)) return true
    seen.add(file)
    if (!existsSync(file)) return false
    const text = textOf(file).replace(/\/\*[\s\S]*?\*\//g, ' ')
    for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g))
      for (const part of m[1].split(',')) { const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/).at(-1); if (name) names.add(name) }
    for (const m of text.matchAll(/export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:const|let|var|function|class|interface|type|enum)\s+(\w+)/g)) names.add(m[1])
    for (const m of text.matchAll(/export\s+(?:type\s+)?\*\s+as\s+(\w+)/g)) names.add(m[1])
    for (const m of text.matchAll(/export\s+(?:type\s+)?\*\s+from\s*['"]([^'"]+)['"]/g)) {
      if (!m[1].startsWith('.')) return false
      const base = resolve(dirname(file), m[1].replace(/\.(js|ts)$/, ''))
      const next = [`${base}.d.ts`, `${base}.ts`, join(base, 'index.d.ts'), join(base, 'index.ts')].find((f) => existsSync(f))
      if (!next || !read(next)) return false
    }
    return true
  }
  return read(join(dir, adapter === 'astro' ? 'src/index.ts' : 'dist/index.d.ts')) ? names : null
}

/**
 * Whether a project can import this type. The installed package decides; without one the registry says what holds for its version.
 * `use`: a component and its prop of that type. `listed`: true or false from a newer registry.
 */
export function importLine(proj, adapter, name, use, listed) {
  const p = proj.installed[adapter]
  const names = p?.dir && adapter !== 'blade' && adapter !== 'html' ? exportsOf(p.dir, adapter) : null
  if (!names && typeof listed === 'boolean') return `import: the ${adapter} package of the registry's version ${listed ? 'exports it' : 'does NOT export it'}; not checked against an installed package.`
  if (!names) return `import: unknown (${p?.dir ? 'the exports of the installed package could not be read' : `no ${adapter} package is installed here`}); do not import it before you have checked.`
  if (names.has(name)) return `import type { ${name} } from '${p.name}'`
  return `CANNOT BE IMPORTED: ${p.name} ${p.version} does not export ${name}. ${use ? `Take it from the component, InstanceType<typeof ${use.component}>['$props']['${use.prop}'], or write` : 'Write'} the type out in the project, with only the fields you use.`
}
