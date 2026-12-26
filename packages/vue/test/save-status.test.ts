import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ISaveStatus, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const NOW = Date.parse('2027-01-01T12:00:00Z')
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

const mountIt = (props: Record<string, unknown> = {}) => mount(ISaveStatus, { props, global: { plugins: [IspaElement] } })
const status = (w: ReturnType<typeof mountIt>) => w.get('[role="status"]')

describe('ISaveStatus', () => {
  it('idle shows nothing but keeps the live region in the page', () => {
    const w = mountIt()
    expect(w.attributes('data-state')).toBe('idle')
    expect(status(w).text()).toBe('')
    expect(w.text()).toBe('')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.find('button').exists()).toBe(false)
  })

  it('saving shows a spinner and the text, hidden from assistive technology and outside the live region', () => {
    const w = mountIt({ state: 'saving' })
    expect(w.get('[data-part="saving"]').text()).toBe('Saving…')
    expect(w.get('[data-part="saving"]').attributes('aria-hidden')).toBe('true')
    expect(status(w).text()).toBe('')
    expect(w.get('svg').attributes('aria-hidden')).toBe('true')
    expect(w.html()).toContain('animate-spin')
    expect(w.html()).toContain('motion-reduce:animate-none')
  })

  it('saved says "Saved" in the live region', () => {
    const w = mountIt({ state: 'saved' })
    expect(status(w).text()).toBe('Saved')
    expect(w.find('button').exists()).toBe(false)
  })

  it('saved with a time says how long ago, and refreshes once a minute', async () => {
    const w = mountIt({ state: 'saved', savedAt: new Date(NOW - 2 * 60_000).toISOString(), locale: 'en' })
    const time = () => w.get('[data-part="time"]').text()
    expect(time()).toBe('Saved 2 minutes ago')
    // The live region says "Saved" once; the ticking time is outside it.
    expect(status(w).text()).toBe('Saved')
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(time()).toBe('Saved 3 minutes ago')
    expect(status(w).text()).toBe('Saved')
  })

  it('stops refreshing when it is no longer saved', async () => {
    const w = mountIt({ state: 'saved', savedAt: NOW })
    await w.setProps({ state: 'idle' })
    expect(vi.getTimerCount()).toBe(0)
    w.unmount()
  })

  it('a savedAt that is not a time falls back to "Saved"', () => {
    expect(status(mountIt({ state: 'saved', savedAt: 'later' })).text()).toBe('Saved')
  })

  it('error says so in the live region and offers Retry, which fires retry', async () => {
    const w = mountIt({ state: 'error' })
    expect(status(w).text()).toBe('Could not save')
    const retry = w.get('button')
    expect(retry.attributes('type')).toBe('button')
    expect(retry.text()).toBe('Retry')
    await retry.trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('has no more than one live region', () => {
    expect(mountIt({ state: 'error' }).findAll('[role="status"],[aria-live]')).toHaveLength(1)
  })

  it('matches its contract', () => {
    expectContract(ISaveStatus, 'save-status')
  })
})
