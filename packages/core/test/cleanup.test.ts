import { describe, expect, it } from 'vitest'
import { createCleanup } from '../src/index.ts'

describe('createCleanup', () => {
  it('cleanup runs once in reverse order', () => {
    const calls: number[] = []
    const c = createCleanup()
    c.add(() => calls.push(1))
    c.add(() => calls.push(2))
    c.add(() => calls.push(3))
    c.run()
    c.run()
    expect(calls).toEqual([3, 2, 1])
  })
})
