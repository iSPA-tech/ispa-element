import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: a list of 2,000 stays small in the document and typing filters without lag. */
export const gateActions = [
  async (page: Page) => {
    const parish = page.getByTestId('parish')
    await parish.click()
    // Opens at the chosen option, with only a window of rows rendered.
    await expect(page.getByRole('option', { name: 'Giáo xứ 1200' })).toBeVisible()
    expect(await page.getByRole('option').count()).toBeLessThanOrEqual(40)
    // The scroll height stands for every row: 2,000 rows of 32px plus the padding of the list.
    expect(await page.getByRole('listbox').evaluate((el) => el.scrollHeight)).toBe(2000 * 32 + 8)

    // Each keystroke filters 2,000 options: the whole word is typed and shown well within a second.
    const started = Date.now()
    await parish.pressSequentially('0199')
    await expect(page.getByRole('option')).toHaveCount(1)
    expect(Date.now() - started).toBeLessThan(1000)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('parish-value')).toHaveText('Parish: 199')
  },
  async (page: Page) => {
    // The keyboard reaches the far end of the list, and the rows follow.
    const parish = page.getByTestId('parish')
    await parish.press('ArrowDown')
    await page.keyboard.press('End')
    await expect(page.getByRole('option', { name: 'Giáo xứ 2000' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('parish-value')).toHaveText('Parish: 2000')
  },
]
