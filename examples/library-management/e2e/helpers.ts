import { expect, test as base, type Page } from '@playwright/test'

/** The same "today", so due dates and overdue loans are the same in every run. */
export const NOW = new Date(2026, 11, 29, 10, 0)

/** Every test fails on a console warning, a console error or an uncaught error. */
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(String(error)))
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
      })
      // Not `setFixedTime`: Vue compares event and listener times, so a clock that stands still swallows events.
      await page.clock.install({ time: NOW })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

type Fake = { calls: string[]; setMode: (mode: string) => void; delayNext: (name: string, ms: number) => void }
export const calls = (page: Page, name: string) => page.evaluate((n) => (window as unknown as { libraryApi: Fake }).libraryApi.calls.filter((c) => c === n).length, name)
export const setMode = (page: Page, mode: string) => page.evaluate((m) => (window as unknown as { libraryApi: Fake }).libraryApi.setMode(m), mode)
export const delayNext = (page: Page, name: string, ms: number) => page.evaluate(([n, t]) => (window as unknown as { libraryApi: Fake }).libraryApi.delayNext(n as string, t as number), [name, ms])

export const count = (page: Page) => page.getByTestId('count')
export const loaded = (page: Page) => expect(count(page)).toHaveText(/^\d+ (books?|readers?|loans?)$/)

export async function choose(page: Page, combobox: string, typed: string, option: RegExp) {
  const field = page.getByRole('combobox', { name: combobox })
  await field.click()
  await field.fill(typed)
  await page.getByRole('option', { name: option }).click()
}

/** The visible toast; the same text is also announced by a hidden live region. */
export const toast = (page: Page, text: string | RegExp) => page.locator('[data-part="content"]').filter({ hasText: text })
