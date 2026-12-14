import Ajv from 'ajv'
import matter from 'gray-matter'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export type Contract = {
  id: string
  status: 'stable' | 'beta' | 'planned'
  summary: string
  anatomy: string[]
  api: {
    props: Record<string, { type: string; default?: unknown; values?: unknown[]; since?: string; deprecated_alias?: string }>
    slots: string[]
    events: string[]
  }
  states: string[]
  keyboard: { keys: string[]; action: string; wraps?: boolean }[]
  aria: { role?: string; item_role?: string; attributes: string[] }
  motion: { part: string; property: string[]; duration: string; curve: string; delay?: string; stagger?: string; reduced: string }[]
  footprint: { width: 'fluid' | 'fixed'; min_width?: string; height?: string }
  strings: Record<string, string>
  depends_on: string[]
  gate: ('light' | 'dark' | '375px' | 'keyboard' | 'reduced-motion' | 'axe' | 'no-console-errors')[]
  /** Feeds the phase A antd codemod (spec 11a). */
  replaces?: Replaces
  /** More antd tags that become this component, each with its own mapping (`a-input-password` on `input`). */
  also_replaces?: Replaces[]
}

/** How one antd tag or imperative API maps to the component. Names are camelCase. */
export type Replaces = {
  antd: string
  props: Record<string, string>
  events: Record<string, string>
  slots: Record<string, string>
  unsupported: string[]
  /** Values that change, by antd prop: `{ size: { small: xs, middle: base, large: lg } }`. A value not listed stays, unless the table has `'*'`: then it becomes that. */
  values: Record<string, Record<string, string>>
  /** Attributes the rewritten element gets when the page did not set them: `{ type: password }`. Element names. */
  adds: Record<string, string>
}

export class ContractError extends Error {
  readonly file: string
  readonly problems: string[]
  constructor(file: string, problems: string[]) {
    super(`Invalid contract ${file}:\n${problems.map((p) => `  - ${p}`).join('\n')}`)
    this.name = 'ContractError'
    this.file = file
    this.problems = problems
  }
}

export const DEFAULT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../components')

// Read at runtime so the same path works from src/ and from dist/ (schema.json sits in the package root).
const schema = JSON.parse(readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../schema.json'), 'utf8'))

const validate = new Ajv({ allErrors: true, strict: true }).compile<Contract>(schema)

/** Parse and validate one contract file's text. `name` is only used in error messages. */
export function parseContract(source: string, name: string): Contract {
  const data = matter(source).data
  if (!validate(data)) {
    throw new ContractError(
      name,
      (validate.errors ?? []).map((e) => {
        const extra = e.keyword === 'additionalProperties' ? ` "${(e.params as { additionalProperty: string }).additionalProperty}"` : ''
        const missing = e.keyword === 'required' ? ` "${(e.params as { missingProperty: string }).missingProperty}"` : ''
        return `${e.instancePath || '/'} ${e.message}${extra}${missing}`
      }),
    )
  }
  // Optional replaces fields are filled so the Contract type holds for every consumer (phase A codemod).
  for (const r of [data.replaces, ...(data.also_replaces ?? [])]) {
    if (!r) continue
    r.props ??= {}
    r.events ??= {}
    r.slots ??= {}
    r.unsupported ??= []
    r.values ??= {}
    r.adds ??= {}
  }
  return data
}

export function loadContract(id: string, dir: string = DEFAULT_DIR): Contract {
  const file = path.join(dir, `${id}.md`)
  return parseContract(readFileSync(file, 'utf8'), file)
}

export function listContracts(dir: string = DEFAULT_DIR): Contract[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => loadContract(f.slice(0, -3), dir))
}

export { renderHeader, DOCS_HOST } from './header.ts'
