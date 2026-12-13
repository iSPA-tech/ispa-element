import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 26, sm: 28, base: 32, md: 36, lg: 40 }

/** Footprint: every size of the control scale, in pixels. */
export const gateActions = [
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) expect((await page.locator(`[data-size-example="${size}"]`).boundingBox())?.height, size).toBe(height)
    // A dashed edge adds nothing to the height.
    expect((await page.getByRole('button', { name: 'Dashed' }).boundingBox())?.height).toBe(32)
  },
  // ant-design's text button: the full text colour (the page heading's), no fill, no edge; a soft fill on hover.
  async (page: Page) => {
    const text = page.getByTestId('text-button')
    const style = () => text.evaluate((el) => { const s = getComputedStyle(el); return { color: s.color, background: s.backgroundColor } })
    const tokens = await page.evaluate(() => {
      const probe = (cls: string) => { const el = document.createElement('i'); el.className = cls; document.body.append(el); const s = getComputedStyle(el); const out = { color: s.color, background: s.backgroundColor }; el.remove(); return out }
      return { ink: probe('text-ink').color, muted: probe('text-ink-muted').color, sunken: probe('bg-surface-sunken').background }
    })
    await page.mouse.move(0, 0)
    expect(await style()).toEqual({ color: tokens.ink, background: 'rgba(0, 0, 0, 0)' })
    expect(tokens.ink).not.toBe(tokens.muted)
    await text.hover()
    await expect.poll(async () => (await style()).background).toBe(tokens.sunken)
  },
]
