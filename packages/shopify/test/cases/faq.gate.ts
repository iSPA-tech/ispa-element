import { expect, type Page } from '@playwright/test'

const press = (name: string) => async (page: Page) => page.getByText(name).click()
export const gateActions = {
  basic: [press('Can I return something?'), async (page: Page) => expect(page.getByText('Write here how a buyer returns an order')).toBeVisible()],
  // One answer at a time: the browser closes the first.
  accordion: [press('How can I pay?'), async (page: Page) => expect(page.locator('details[open]')).toHaveCount(1)],
}
