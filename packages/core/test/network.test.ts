import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { networkNotice, watchNetwork } from '../src/network.ts'

const setOnline = (value: boolean) => Object.defineProperty(navigator, 'onLine', { value, configurable: true })

beforeEach(() => {
  vi.useFakeTimers()
  setOnline(true)
})
afterEach(() => {
  vi.useRealTimers()
  setOnline(true)
})

describe('watchNetwork', () => {
  it('calls back once at start with the current state', () => {
    setOnline(false)
    const seen: boolean[] = []
    const stop = watchNetwork((online) => seen.push(online))
    expect(seen).toEqual([false])
    stop()
  })

  it('follows the online and offline events', () => {
    const seen: boolean[] = []
    const stop = watchNetwork((online) => seen.push(online))
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    expect(seen).toEqual([true, false, true])
    stop()
  })

  it('stops listening after cleanup', () => {
    const seen: boolean[] = []
    watchNetwork((online) => seen.push(online))()
    window.dispatchEvent(new Event('offline'))
    expect(seen).toEqual([true])
  })
})

describe('networkNotice', () => {
  it('is online at start and shows nothing', () => {
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    expect(seen).toEqual(['online'])
    stop()
  })

  it('goes offline, then restored for 3 seconds, then online', () => {
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    expect(seen).toEqual(['online', 'offline', 'restored'])
    vi.advanceTimersByTime(2_999)
    expect(seen).toHaveLength(3)
    vi.advanceTimersByTime(1)
    expect(seen).toEqual(['online', 'offline', 'restored', 'online'])
    stop()
  })

  it('starting offline shows offline at once', () => {
    setOnline(false)
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    expect(seen).toEqual(['offline'])
    stop()
  })

  it('going offline again while restored cancels the timer', () => {
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    window.dispatchEvent(new Event('offline'))
    vi.advanceTimersByTime(5_000)
    expect(seen).toEqual(['online', 'offline', 'restored', 'offline'])
    stop()
  })

  it('an online event that was never offline stays online', () => {
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    window.dispatchEvent(new Event('online'))
    expect(seen).toEqual(['online'])
    stop()
  })

  it('cleanup clears the timer and the listeners', () => {
    const seen: string[] = []
    const stop = networkNotice((state) => seen.push(state))
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    stop()
    vi.advanceTimersByTime(5_000)
    window.dispatchEvent(new Event('offline'))
    expect(seen).toEqual(['online', 'offline', 'restored'])
  })
})
