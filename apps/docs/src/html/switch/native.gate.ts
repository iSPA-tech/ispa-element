import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: Space and a press toggle the native box, and the knob follows it. */
export const gateActions = [
  async (page: Page) => {
    const small = page.getByRole('switch', { name: 'Weekly summary (small)' })
    const knob = small.locator('xpath=..').locator('.ispa-switch__knob')
    const before = (await knob.boundingBox())!.x
    await small.focus()
    await expect(small).not.toBeChecked()
    await page.keyboard.press('Space')
    await expect(small).toBeChecked()
    await expect.poll(async () => (await knob.boundingBox())!.x - before).toBeCloseTo(20, 0)
  },
  async (page: Page) => {
    const regular = page.getByRole('switch', { name: 'Notifications (default)' })
    await regular.click()
    await expect(regular).not.toBeChecked()
    // The text of a labelled switch is part of its target.
    await page.getByText('Repeat this event').click()
    await expect(page.getByRole('switch', { name: 'Repeat this event' })).not.toBeChecked()
    await expect(page.getByRole('switch', { name: 'Two-step sign-in' })).toHaveAccessibleDescription(/code from your phone/)
  },
  async (page: Page) => {
    // Only the icon of the state shows.
    const icons = page.getByRole('switch', { name: 'Notifications, with icon' }).locator('xpath=..')
    await expect(icons.locator('.ispa-switch__icon-on')).toHaveCSS('opacity', '1')
    await expect(icons.locator('.ispa-switch__icon-off')).toHaveCSS('opacity', '0')
    await icons.locator('input').click()
    await expect(icons.locator('.ispa-switch__icon-on')).toHaveCSS('opacity', '0')
    await expect(icons.locator('.ispa-switch__icon-off')).toHaveCSS('opacity', '1')
  },
]
