import { expect, type Page } from '@playwright/test'

// The gate freezes the clock before the page loads, so the numbers and the date are the same on every run.
export const gateClock = '2027-01-01T00:00:00Z'

const timer = (page: Page, name: string) => page.getByRole('timer', { name })
const digits = (page: Page, name: string) => timer(page, name).locator('.ispa-countdown__digit')

// Each unit is a card with two digits. 3 days and 3.5 hours ahead: 03, 03, 30, 00. The cards are hidden from
// assistive technology; the words for screen readers are the same as in the default look.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(digits(page, 'Sale ends')).toHaveText(['0', '3', '0', '3', '3', '0', '0', '0'])
    await expect(digits(page, 'Doors open')).toHaveText(['7', '5', '3', '0'])
    await expect(timer(page, 'Sale ends').locator('.ispa-countdown__summary')).toHaveText('3 days, 3 hours, 30 minutes left')
    const card = await timer(page, 'Sale ends').locator('.ispa-countdown__value').first().boundingBox()
    expect(card!.height).toBe(64)
  },
  async (page) => {
    await page.clock.setFixedTime('2027-01-02T00:00:00Z')
    await expect(digits(page, 'Sale ends')).toHaveText(['0', '2', '0', '3', '3', '0', '0', '0'])
  },
]
