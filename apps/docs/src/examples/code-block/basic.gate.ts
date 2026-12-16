import { expect, type Page } from '@playwright/test'

const block = (page: Page, id: string) => page.getByTestId(id)
const tab = (page: Page, id: string, name: string) => block(page, id).getByRole('tab', { name, exact: true })

// Layout shift is counted without `buffered` (only what happens from now on) and without the "recent input" waiver,
// because a click is exactly what must not move anything. Only shifts inside the example count: the docs page has
// its own fixed toast host, which is not the component's.
const watchShift = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __shift: number }
    w.__shift = 0
    new PerformanceObserver((list) => {
      type Shift = { value: number; sources: Array<{ node: Element | null }> }
      for (const entry of list.getEntries() as unknown as Shift[]) {
        if (entry.sources.some((s) => s.node?.closest?.('[data-example-root]'))) w.__shift += entry.value
      }
    }).observe({ type: 'layout-shift' })
  })
const shift = (page: Page) => page.evaluate(() => (window as unknown as { __shift: number }).__shift)
const top = (page: Page, id: string) => block(page, id).evaluate((el) => el.getBoundingClientRect().top)

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // CLS 0 across a tab change: the block keeps its height and the text below does not move.
    await page.setViewportSize({ width: 1280, height: 900 })
    await watchShift(page)
    const height = (await block(page, 'install').boundingBox())!.height
    const below = await top(page, 'after')
    await tab(page, 'install', 'pnpm').click()
    await expect(tab(page, 'install', 'pnpm')).toHaveAttribute('aria-selected', 'true')
    await tab(page, 'install', 'yarn').click()
    await expect(block(page, 'install').getByText('yarn dlx ispa-element init')).toBeVisible()
    await tab(page, 'install', 'npm').click()
    await expect(block(page, 'install').getByText('npm install @ispa-tech/element-vue')).toBeVisible()
    await page.waitForTimeout(300)
    expect((await block(page, 'install').boundingBox())!.height).toBe(height)
    expect(await top(page, 'after')).toBe(below)
    expect(await shift(page)).toBe(0)
  },
  async (page) => {
    // The arrow keys choose a tab as they move; the other block of the group follows by label.
    await tab(page, 'install', 'npm').focus()
    await page.keyboard.press('ArrowRight')
    await expect(tab(page, 'install', 'pnpm')).toBeFocused()
    await page.keyboard.press('End')
    await expect(tab(page, 'install', 'yarn')).toHaveAttribute('aria-selected', 'true')
    await expect(tab(page, 'again', 'yarn')).toHaveAttribute('aria-selected', 'true')
    await tab(page, 'again', 'npm').click()
    await expect(tab(page, 'install', 'npm')).toHaveAttribute('aria-selected', 'true')
    expect(await page.evaluate(() => localStorage.getItem('ispa.code-block.pm'))).toBe('npm')
  },
  async (page) => {
    // Copy takes the code of the tab that is shown.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await tab(page, 'install', 'yarn').click()
    await block(page, 'install').getByRole('button', { name: 'Copy' }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('yarn add @ispa-tech/element-vue\nyarn dlx ispa-element init\nyarn dev')
  },
]
