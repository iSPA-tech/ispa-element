import Ajv from 'ajv'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadContract } from '../src/index.ts'

const contracts = fileURLToPath(new URL('..', import.meta.url))
const repository = fileURLToPath(new URL('../../..', import.meta.url))
const json = (file: string) => JSON.parse(readFileSync(`${contracts}${file}`, 'utf8'))

type Pair = { implementation: string; compatibility: string; release: string; differences?: string[]; maintainers: string[] }
const components: Record<string, Record<string, Pair>> = json('adapter-status.json').components
const pairs = Object.entries(components).flatMap(([id, adapters]) => Object.entries(adapters).map(([adapter, pair]) => ({ id, adapter, pair })))

/** Where an adapter keeps a component. */
const sources: Record<string, (id: string) => string[]> = {
  vue: (id) => [`packages/vue/src/components/i-${id}.vue`],
  react: (id) => [`packages/react/src/components/i-${id}.tsx`],
  svelte: (id) => [`packages/svelte/src/components/i-${id}.svelte`],
  astro: (id) => [`packages/astro/src/components/i-${id}.astro`],
  // A script of its own, or CSS classes on the markup of the page, which the docs app shows.
  html: (id) => [`packages/html/src/${id}.ts`, `apps/docs/src/html/${id}`],
  alpine: (id) => [`packages/alpine/src/${id}.ts`],
  blade: (id) => [`packages/blade/resources/views/components/${id}.blade.php`],
  flutter: (id) => [`packages/flutter/lib/src/components/i_${id.replaceAll('-', '_')}.dart`],
  'react-native': (id) => [`packages/react-native/src/components/i-${id}.tsx`],
}
const ids = readdirSync(`${contracts}components`).map((file) => file.replace(/\.md$/, ''))

describe('adapter-status.json', () => {
  it('has the shape of its schema', () => {
    const validate = new Ajv({ allErrors: true }).compile(json('adapter-status.schema.json'))
    validate(json('adapter-status.json'))
    expect(validate.errors ?? []).toEqual([])
  })

  it('lists only components that have a contract, and adapters that have them', () => {
    expect(Object.keys(components).filter((id) => !ids.includes(id))).toEqual([])
    for (const { id, adapter, pair } of pairs) {
      const there = sources[adapter]!(id).some((path) => existsSync(`${repository}${path}`))
      expect(there, `${id} in ${adapter}`).toBe(pair.implementation !== 'missing')
    }
  })

  it('calls nothing stable or full and names no maintainer, and is never ahead of the contract', () => {
    const order = ['planned', 'beta', 'stable']
    for (const { id, adapter, pair } of pairs) {
      expect(pair.release, `${id} in ${adapter}`).not.toBe('stable')
      expect(pair.compatibility, `${id} in ${adapter}`).not.toBe('full')
      expect(pair.maintainers, `${id} in ${adapter}`).toEqual([])
      expect(order.indexOf(pair.release)).toBeLessThanOrEqual(order.indexOf(loadContract(id, `${contracts}components`).status === 'stable' ? 'stable' : 'beta'))
    }
  })

  // The registry is generated from the sources of the adapters and checked by `pnpm registry:check`.
  it('lists every contract name that the registry does not find in an adapter', () => {
    for (const { id, adapter, pair } of pairs) {
      const file = `${contracts}registry/${adapter}/${id}.json`
      if (!existsSync(file)) continue
      const names = Object.values<string[]>(json(`registry/${adapter}/${id}.json`).api?.missing ?? {}).flat()
      if (names.length === 0) continue
      expect(pair.compatibility, `${id} in ${adapter}`).toBe('partial')
      const listed = (pair.differences ?? []).join(' ').split(/[^\w:-]+/)
      expect(names.filter((name) => !listed.includes(name)), `${id} in ${adapter}`).toEqual([])
    }
  })
})
