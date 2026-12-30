import { expect, type Page } from '@playwright/test'

/** The page is static, so the gate answers the request itself and reads what a new size asks for: one request, and never a page past the end. */
export const gateActions = [
  async (page: Page) => {
    const start = page.url()
    const asked: URL[] = []
    await page.route(/per_page=/, (route) => {
      asked.push(new URL(route.request().url()))
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Asked</title>' })
    })
    for (const [keep, size, wanted] of [['first', '20', null], ['item', '20', '3'], ['page', '20', '5'], ['page', '50', '2'], ['item', '50', '1']] as const) {
      asked.length = 0
      await page.locator(`[data-keep="${keep}"] select`).selectOption(size)
      await expect(page).toHaveTitle('Asked')
      expect(asked.map(({ searchParams: query }) => [query.get('page'), query.get('per_page')]), keep).toEqual([[wanted, size]])
      await page.goto(start)
    }
  },
]
