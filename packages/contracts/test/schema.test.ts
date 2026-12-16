import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { ContractError, loadContract, parseContract } from '../src/index.ts'
import matter from 'gray-matter'
import { readFileSync } from 'node:fs'

const fixtures = fileURLToPath(new URL('../fixtures', import.meta.url))
const source = (name: string) => readFileSync(`${fixtures}/${name}.md`, 'utf8')

describe('contract schema', () => {
  it('accepts a valid contract', () => {
    expect(loadContract('valid', fixtures).id).toBe('fixture')
  })

  it('rejects a replaces block: the migration mappings live in the codemod', () => {
    const { data, content } = matter(source('valid'))
    data.replaces = { tag: 'a-switch' }
    expect(() => parseContract(matter.stringify(content, data), 'replaces')).toThrow(/replaces/)
  })

  it('rejects unknown top-level fields', () => {
    expect(() => loadContract('unknown-field', fixtures)).toThrow(ContractError)
    expect(() => loadContract('unknown-field', fixtures)).toThrow(/keybaord/)
  })

  it('requires reduced on every motion entry', () => {
    const { data, content } = matter(source('valid'))
    delete data.motion[0].reduced
    expect(() => parseContract(matter.stringify(content, data), 'no-reduced')).toThrow(/reduced/)
  })
})
