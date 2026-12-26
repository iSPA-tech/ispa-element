import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: Space toggles, and the select-all box goes from some to all to none. */
export const gateActions = [
  async (page: Page) => {
    await page.getByTestId('agree').focus()
    await page.keyboard.press('Space')
    await expect(page.getByTestId('agree-state')).toHaveText('Agreed: true')
  },
  async (page: Page) => {
    const all = page.getByTestId('all')
    await expect(all).toBeChecked({ indeterminate: true })
    await all.click()
    await expect(page.getByTestId('days')).toHaveText('Days: mon, tue, wed')
    await expect(all).toBeChecked()
    await all.click()
    await expect(page.getByTestId('days')).toHaveText('Days:')
  },
  async (page: Page) => {
    await page.getByLabel('Tuesday').check()
    await expect(page.getByTestId('days')).toHaveText('Days: tue')
    await expect(page.getByTestId('all')).toBeChecked({ indeterminate: true })
    // The box is 16px.
    expect((await page.getByTestId('agree').boundingBox())?.height).toBe(16)
  },
]
