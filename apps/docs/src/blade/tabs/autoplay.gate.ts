import { expect, type Page } from '@playwright/test'

const tab = (page: Page, name: string) => page.getByRole('tablist', { name: 'Plans' }).getByRole('tab', { name })
const chosen = (page: Page) => page.locator('[role="tab"][aria-selected="true"]')

// Autoplay runs unless the OS asks for reduced motion; then there is no button, no timer and nothing moves.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Start: it moves from Overview to Usage by itself (or, under reduced motion, stays and shows no control).
  async (page) => {
    await page.getByRole('button', { name: 'Start the demo' }).click()
    await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true')
    const live = await page.evaluate(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (!live) {
      await expect(page.locator('[data-part="autoplay"]')).toBeHidden()
      await page.waitForTimeout(1800)
      await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true')
      return
    }
    await expect(page.locator('[data-part="autoplay"]')).toHaveAccessibleName('Pause')
    await expect(tab(page, 'Overview').locator('[data-part="timer"]')).toBeVisible()
    await expect(tab(page, 'Usage')).toHaveAttribute('aria-selected', 'true')
  },
  // The button pauses and resumes it.
  async (page) => {
    const button = page.locator('[data-part="autoplay"]')
    if (!(await button.isVisible())) return
    await button.click()
    await expect(button).toHaveAccessibleName('Play')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    const before = await chosen(page).innerText()
    await page.waitForTimeout(1800)
    expect(await chosen(page).innerText()).toBe(before)
    await button.click()
    await expect(button).toHaveAccessibleName('Pause')
    await expect.poll(() => chosen(page).innerText()).not.toBe(before)
  },
  // A click on a tab ends it for good: the chosen tab stays and the button offers Play.
  async (page) => {
    const button = page.locator('[data-part="autoplay"]')
    if (!(await button.isVisible())) return
    await tab(page, 'Billing').click()
    await expect(tab(page, 'Billing')).toHaveAttribute('aria-selected', 'true')
    await expect(button).toHaveAccessibleName('Play')
    await page.waitForTimeout(1800)
    await expect(tab(page, 'Billing')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('[data-part="timer"]:visible')).toHaveCount(0)
  },
]
