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

  it('accepts a contract with a replaces block', () => {
    expect(loadContract('with-replaces', fixtures).replaces?.antd).toBe('a-switch')
  })

  it('replaces defaults are filled', () => {
    const { data, content } = matter(source('with-replaces'))
    data.replaces = { antd: 'a-switch' }
    const c = parseContract(matter.stringify(content, data), 'defaults')
    expect(c.replaces).toEqual({ antd: 'a-switch', props: {}, events: {}, slots: {}, unsupported: [], values: {}, adds: {} })
  })

  it('rejects replaces without antd', () => {
    const { data, content } = matter(source('with-replaces'))
    delete data.replaces.antd
    expect(() => parseContract(matter.stringify(content, data), 'no-antd')).toThrow(ContractError)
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
