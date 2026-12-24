import { expect, type Page } from '@playwright/test'

// The gate freezes the clock before the page loads, so the numbers and the date are the same on every run.
export const gateClock = '2027-01-01T00:00:00Z'

const timer = (page: Page, name: string) => page.getByRole('timer', { name })
const values = (page: Page, name: string) => timer(page, name).locator('.ispa-countdown__value')

// 3 days and 3.5 hours ahead: the boxes show 03, 03, 30 and 00. When the clock moves on, the next tick shows it. The
// words for screen readers sit in a plain element, not in a live region.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(values(page, 'Sale ends')).toHaveText(['03', '03', '30', '00'])
    await expect(values(page, 'Doors open')).toHaveText(['75', '30'])
    await expect(timer(page, 'Sale ends').locator('.ispa-countdown__boxes')).toHaveAttribute('data-ended', 'false')
    await expect(timer(page, 'Sale ends').locator('.ispa-countdown__summary')).toHaveText('3 days, 3 hours, 30 minutes left')
    await expect(timer(page, 'Sale ends').locator('[aria-live]')).toHaveCount(0)
  },
  async (page) => {
    await page.clock.setFixedTime('2027-01-02T00:00:00Z')
    await expect(values(page, 'Sale ends')).toHaveText(['02', '03', '30', '00'])
  },
]
