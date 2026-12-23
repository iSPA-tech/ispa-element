import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAnnouncer } from '../src/announcer.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('writes the first message at once and the others one by one', () => {
  const written: string[] = []
  const { say } = createAnnouncer((text) => written.push(text), 150)
  say('First saved')
  say('Second thing')
  expect(written).toEqual(['First saved'])
  vi.advanceTimersByTime(150)
  expect(written).toEqual(['First saved', 'Second thing'])
  // The same words again: the region is emptied in between.
  say('Second thing')
  vi.advanceTimersByTime(300)
  expect(written.slice(2)).toEqual(['', 'Second thing'])
})

it('stop drops what is waiting', () => {
  const write = vi.fn()
  const { say, stop } = createAnnouncer(write)
  say('a')
  say('b')
  stop()
  vi.advanceTimersByTime(1000)
  expect(write.mock.calls).toEqual([['a']])
})
