import { loadContract } from '@ispa-tech/element-contracts'
import type { Component } from 'vue'
import { expect } from 'vitest'

type PropOption = { default?: unknown } | null | undefined

/**
 * Assert that a component matches its contract: every contract prop exists with the contract default,
 * every contract event is declared in `emits`, and every `deprecated_alias` is accepted as a prop.
 * Test helper only: it is not exported from the package.
 */
export function expectContract(component: Component, id: string, dir?: string): void {
  const contract = loadContract(id, dir)
  const raw = (component as { props?: unknown }).props
  const props: Record<string, PropOption> = Array.isArray(raw)
    ? Object.fromEntries(raw.map((n: string) => [n, undefined]))
    : ((raw ?? {}) as Record<string, PropOption>)
  const emitsRaw = (component as { emits?: unknown }).emits
  const emits = Array.isArray(emitsRaw) ? emitsRaw : Object.keys((emitsRaw ?? {}) as object)

  for (const [name, spec] of Object.entries(contract.api.props)) {
    expect(Object.keys(props), `prop ${name}`).toContain(name)
    if ('default' in spec) {
      const d = props[name]?.default
      const actual = typeof d === 'function' && spec.type !== 'function' ? (d as () => unknown)() : d
      expect(actual, `default of ${name}`).toEqual(spec.default)
    }
    if (spec.deprecated_alias) expect(Object.keys(props), `alias ${spec.deprecated_alias}`).toContain(spec.deprecated_alias)
  }
  for (const event of contract.api.events) expect(emits, `event ${event}`).toContain(event)
}
