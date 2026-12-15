import { expect, type Page } from '@playwright/test'

const section = (page: Page, id: string) => page.getByTestId(id)

// Each backdrop is hidden from assistive technology, fills its section exactly, sits behind the text and lets the
// pointer through; the grid shows its beams only under the expressive motion switch and never under reduced motion (the calm render is the static pattern).
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    for (const id of ['grid', 'dots', 'aurora']) {
      const backdrop = section(page, id).locator('.i-backdrop')
      await expect(backdrop).toHaveAttribute('aria-hidden', 'true')
      await expect(section(page, id).getByRole('heading')).toBeVisible()
      const [outer, inner] = await Promise.all([section(page, id).boundingBox(), backdrop.boundingBox()])
      expect(Math.round(inner!.width)).toBe(Math.round(outer!.width) - 2)
      expect(Math.round(inner!.height)).toBe(Math.round(outer!.height) - 2)
      expect(await backdrop.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
    }
  },
  async (page) => {
    const expressive = await page.evaluate(() => document.documentElement.dataset.motion === 'expressive' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    const beams = section(page, 'grid').locator('[data-part="beam"]')
    await expect(beams).toHaveCount(2)
    const display = await beams.evaluateAll((els) => els.map((el) => getComputedStyle(el).display))
    expect(display).toEqual(expressive ? ['block', 'block'] : ['none', 'none'])
    await expect(section(page, 'dots').locator('[data-part="beam"]')).toHaveCount(0)
    await expect(section(page, 'aurora').locator('[data-part="blob"]')).toHaveCount(3)
  },
]
