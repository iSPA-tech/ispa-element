import { expect, type Page } from '@playwright/test'

const tip = (page: Page) => page.getByRole('tooltip')

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Hover opens it above the button; leaving closes it.
  async (page) => {
    const button = page.getByRole('button', { name: 'Copy link' })
    await button.hover()
    await expect(tip(page)).toHaveText('Copy the link to this post')
    const [b, t] = [(await button.boundingBox())!, (await tip(page).boundingBox())!]
    expect(t.y + t.height).toBeLessThanOrEqual(b.y)
    await expect(button).toHaveAttribute('aria-describedby', /.+/)
    await page.mouse.move(0, 0)
    await expect(tip(page)).toHaveCount(0)
  },
  // Keyboard focus opens it at once; Escape closes it while the focus stays on the trigger.
  async (page) => {
    await page.getByRole('button', { name: 'Below' }).focus()
    await expect(tip(page)).toHaveText('Opens below when there is room')
    await page.keyboard.press('Escape')
    await expect(tip(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Below' })).toBeFocused()
  },
  // A disabled button: the wrapper takes the focus and shows the reason.
  async (page) => {
    await page.getByRole('button', { name: 'Below' }).blur()
    await page.locator('[data-part="trigger"]').focus()
    await expect(tip(page)).toHaveText('Only the site owner can delete the site')
    await page.locator('[data-part="trigger"]').blur()
    await expect(tip(page)).toHaveCount(0)
    await page.locator('[data-part="trigger"]').hover()
    await expect(tip(page)).toHaveText('Only the site owner can delete the site')
    await page.mouse.move(0, 0)
    await expect(tip(page)).toHaveCount(0)
  },
  // Controlled from outside.
  async (page) => {
    await page.getByTestId('pin').click()
    await expect(tip(page)).toHaveText('Pinned from outside')
    await page.getByTestId('pin').click()
    await expect(tip(page)).toHaveCount(0)
  },
]
