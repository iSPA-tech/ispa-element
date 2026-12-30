import { expect, type Page } from '@playwright/test'

/** From 10 to 20 a page on page 5 of 95 items: `item` goes to the page of item 41, `page` stays on page 5. */
export const gateActions = [
  async (page: Page) => {
    for (const [keep, text] of [['item', 'Page 3, from item 41'], ['page', 'Page 5, from item 81']] as const) {
      const list = page.locator(`[data-keep="${keep}"]`)
      await list.getByRole('combobox').click()
      await page.getByRole('option', { name: '20 / page' }).click()
      await expect(list.getByTestId('log')).toHaveText(text)
    }
  },
]
