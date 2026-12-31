import { expect, test as base, type Page } from '@playwright/test'

/** The same "today", so due dates and late tasks are the same in every run. */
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
      await page.clock.install({ time: NOW })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

type Fake = { calls: string[]; setMode: (mode: string) => void; delayNext: (name: string, ms: number) => void }
declare global {
  interface Window { tasksApi: Fake }
}
export const calls = (page: Page, name: string) => page.evaluate((n) => window.tasksApi.calls.filter((c) => c === n).length, name)
export const setMode = (page: Page, mode: string) => page.evaluate((m) => window.tasksApi.setMode(m), mode)
export const delayNext = (page: Page, name: string, ms: number) => page.evaluate(([n, t]) => window.tasksApi.delayNext(n, t), [name, ms] as const)
export const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('project-tasks')!))

export const count = (page: Page) => page.getByTestId('count')
export const loaded = (page: Page) => expect(count(page)).toHaveText(/^\d+ (tasks?|projects?)$/)
export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

/** Opens a select and takes an option. */
export async function choose(page: Page, combobox: string | RegExp, option: string) {
  await page.getByRole('combobox', { name: combobox }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

/** The visible toast; the same text is also announced by a hidden live region. */
export const toast = (page: Page, text: string | RegExp) => page.locator('[data-part="content"]').filter({ hasText: text })
