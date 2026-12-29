// The facts of a registry entry that are not names: value aliases and unsupported values (read from the source that draws them),
// what the contract says about one package, and the example of that package.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import matter from 'gray-matter'
import type * as TS from 'typescript'
import type { Adapter } from './adapters.ts'
import type { Contract } from './index.ts'
import { abs, find, read } from './workspace.ts'

export type Alias = { prop: string; value: string; same_as: string }
export type ValueFacts = { aliases: Alias[]; unsupported_values: Record<string, string[]> }

/** The keys and string values of the object literal a variable is set to. Spread entries are not followed. */
function literal(file: string, variable: string): Record<string, string> {
  const ts = createRequire(import.meta.url)('typescript') as typeof TS
  const code = file.endsWith('.vue') ? [...read(file).matchAll(/^<script\b[^>]*>\n([\s\S]*?)^<\/script>/gm)].map((one) => one[1]).join('\n') : read(file)
  const tree = ts.createSourceFile(`${file}.ts`, code, ts.ScriptTarget.ESNext, true)
  let found: Record<string, string> | undefined
  const visit = (node: TS.Node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === variable && node.initializer && ts.isObjectLiteralExpression(node.initializer))
      found = Object.fromEntries(
        node.initializer.properties.flatMap((one) =>
          ts.isPropertyAssignment(one) ? [[one.name.getText(tree).replace(/^['"]|['"]$/g, ''), ts.isStringLiteralLike(one.initializer) ? one.initializer.text : '']] : [],
        ),
      )
    node.forEachChild(visit)
  }
  visit(tree)
  if (!found) throw new Error(`${file}: no object literal "${variable}"`)
  return found
}

/** The entries of a `$name = [ 'key' => …, ];` array of a Blade view. */
function phpArray(file: string, variable: string): Record<string, string> {
  const body = read(file).match(new RegExp(`\\$${variable} = \\[\\n([\\s\\S]*?)\\n\\s*\\];`))?.[1]
  if (!body) throw new Error(`${file}: no array "$${variable}"`)
  return Object.fromEntries([...body.matchAll(/^\s*'([^']+)' => (?:'([^']*)')?/gm)].map((one) => [one[1]!, one[2] ?? '']))
}

const CORE_BUTTON = 'packages/core/src/recipes/button.ts'

/** The `variant` names a button draws, and those that draw the same as another. */
function buttonVariants(adapter: Adapter, file: string): { drawn: string[]; aliases: [string, string][] } | null {
  if (adapter === 'vue') {
    const aliases = literal(file, 'variantKeyMap')
    const drawn = [...Object.keys(literal(CORE_BUTTON, 'BUTTON_LOOK')), ...Object.keys(literal(file, 'variantEnabledClasses')), ...Object.keys(aliases)]
    return { drawn, aliases: Object.entries(aliases) }
  }
  if (adapter === 'blade') {
    const aliases = phpArray(file, 'aliases')
    return { drawn: [...Object.keys(phpArray(file, 'enabled')), ...Object.keys(aliases)], aliases: Object.entries(aliases) }
  }
  if (adapter === 'html') return null
  // React, Svelte and Astro draw the look of the shared recipe; only React maps other names to it first.
  const aliases = adapter === 'react' ? literal(file, 'ALIASES') : {}
  return { drawn: [...Object.keys(literal(CORE_BUTTON, 'LOOKS')), ...Object.keys(aliases)], aliases: Object.entries(aliases) }
}

/** Only the button's `variant` is read so far; no other value list is claimed. */
export function valueFacts(component: string, adapter: Adapter, file: string | undefined, contract: Contract['api']['props']): ValueFacts {
  const found = component === 'button' && file ? buttonVariants(adapter, file) : null
  if (!found) return { aliases: [], unsupported_values: {} }
  const missing = (contract.variant?.values as string[]).filter((value) => !found.drawn.includes(value))
  return {
    aliases: found.aliases.map(([value, same_as]) => ({ prop: 'variant', value, same_as })),
    unsupported_values: missing.length ? { variant: missing } : {},
  }
}

const NAMED: Record<Adapter, RegExp> = {
  vue: /\bVue\b/, react: /\bReact\b/, svelte: /\bSvelte\b/, astro: /\bAstro\b/, blade: /\b(?:Blade|Alpine)\b/, html: /\bplain HTML\b|\bHTML and \w+\b|\bin HTML\b/i,
}

/** A name that only says what another adapter is compared with: "as in Vue", "differs from the Vue component", "shared with Vue". */
const COMPARED = /\b(?:as|like|unlike) (?:in |on )?(?:the )?$|\b(?:differs from|shared with|(?:the )?same as)(?: in)? (?:the )?$/i

/** The paragraphs and list items of the contract that say something about the package, as written. */
export function adapterNotes(component: string, adapter: Adapter): string[] {
  const body = matter(read(`packages/contracts/components/${component}.md`)).content
  const named = new RegExp(NAMED[adapter], `g${NAMED[adapter].flags}`)
  const about = (block: string) => [...block.matchAll(named)].some((one) => !COMPARED.test(block.slice(0, one.index)))
  return body
    .replace(/^```[\s\S]*?^```$/gm, '')
    .split(/\n\s*\n|\n(?=\s*[-*] )/)
    .map((block) => block.replace(/\s*\n\s*/g, ' ').trim().replace(/^[-*] /, ''))
    .filter((block) => block && !block.startsWith('#') && !block.startsWith('|') && about(block))
}

/** The headings of the contract, so a reader opens the file only for a part that it has. */
export const sectionsOf = (component: string): string[] =>
  [...matter(read(`packages/contracts/components/${component}.md`)).content.replace(/^```[\s\S]*?^```$/gm, '').matchAll(/^## (.+)$/gm)].map((one) => one[1]!.trim())

const GATE: Record<Adapter, [folder: string, ending: string] | null> = {
  vue: ['examples', 'vue'], react: ['react', 'tsx'], svelte: ['svelte', 'svelte'], html: ['html', 'html'], blade: ['blade', 'blade.php'], astro: null,
}

/** The pages of the documentation app that the browser gate opens for this component in this adapter. */
export function gateExamplesOf(component: string, adapter: Adapter): string[] {
  const place = GATE[adapter]
  return place ? find(`apps/docs/src/${place[0]}/${component}/*.${place[1]}`) : []
}

const EXAMPLE: Record<Adapter, [folder: string, ending: string]> = {
  vue: ['vue/test', 'vue'], react: ['react/test', 'tsx'], svelte: ['svelte/test', 'svelte'], astro: ['astro/test', 'astro'], html: ['html/test', 'html'], blade: ['blade/tests', 'blade.php'],
}

/** The example that the package's own test runs, or null. */
export function exampleOf(component: string, adapter: Adapter): { file: string; code: string } | null {
  const [folder, ending] = EXAMPLE[adapter]
  const file = `packages/${folder}/examples/${component}.${ending}`
  return existsSync(abs(file)) ? { file, code: read(file) } : null
}

export type Snippet = { package: string; path: string; language: string; code: string }
export type Examples = {
  tested: { code: 'example'; in_package: false; file: string } | null
  gate: { in_package: false; url: string; files: string[] } | null
  documentation: Snippet[]
  missing: boolean
}
/** The commit is `source.commit` of registry-manifest.json: a file here names no commit, or it would change with each one. */
const REPOSITORY = 'https://github.com/iSPA-tech/ispa-element/blob/<commit>/'

const fences = (file: string) => [...read(file).matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].map((one) => ({ language: one[1]!, code: one[2]!.trimEnd() }))

/** What shows the component at work, by how far it is proven: code that a test runs, a page that the browser gate opens, code that a text shows. */
export function examplesOf(component: string, adapter: Adapter, pack: string, tested: { file: string } | null, mark: string | null): Examples {
  const gate = gateExamplesOf(component, adapter)
  // The code of a contract is a Vue template. That of a README is for its package; the component is in it when its tag or its class is.
  const own = adapter === 'vue' ? fences(`packages/contracts/components/${component}.md`).filter((one) => one.language === 'vue') : []
  const told = fences(`packages/${adapter}/README.md`).filter((one) => mark !== null && new RegExp(`(?<![\\w-])${mark.replace(/[$.]/g, '\\$&')}(?![\\w-])`).test(one.code.replace(/^import .*$/gm, '')))
  const documentation = [
    ...own.map((one) => ({ package: '@ispa-tech/element-contracts', path: `components/${component}.md`, ...one })),
    ...told.map((one) => ({ package: pack, path: 'README.md', ...one })),
  ]
  return {
    tested: tested && { code: 'example', in_package: false, file: tested.file },
    gate: gate.length ? { in_package: false, url: REPOSITORY, files: gate } : null,
    documentation,
    missing: !tested && !gate.length && !documentation.length,
  }
}
