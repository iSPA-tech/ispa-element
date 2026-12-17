import { describe, expect, it } from 'vitest'
import { detectPlatform } from '../src/platform.ts'

const nav = (userAgent: string, extra: Record<string, unknown> = {}) => ({ userAgent, maxTouchPoints: 0, ...extra }) as unknown as Navigator

describe('detectPlatform', () => {
  it('recognises an iPhone user agent', () => {
    expect(detectPlatform(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', { maxTouchPoints: 5 }))).toBe('ios')
  })

  it('recognises an Android user agent', () => {
    expect(detectPlatform(nav('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', { maxTouchPoints: 5 }))).toBe('android')
  })

  it('recognises an iPad that sends a desktop user agent by its touch points', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15'
    expect(detectPlatform(nav(ua, { maxTouchPoints: 5 }))).toBe('ios')
    // A real Mac has no touch points.
    expect(detectPlatform(nav(ua))).toBe('other')
  })

  it('treats Windows as other', () => {
    expect(detectPlatform(nav('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'))).toBe('other')
  })

  it('reads the platform hint first', () => {
    expect(detectPlatform(nav('Mozilla/5.0 (X11; Linux x86_64)', { userAgentData: { platform: 'Android' } }))).toBe('android')
    expect(detectPlatform(nav('Mozilla/5.0 (Macintosh)', { userAgentData: { platform: 'Windows' } }))).toBe('other')
  })

  it('is other without a navigator', () => {
    expect(detectPlatform(null as unknown as Navigator)).toBe('other')
  })
})
