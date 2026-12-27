import { expect, type Locator, type Page } from '@playwright/test'

type Answer = { delay?: number; fail?: string }
type Fake = { fake: { calls: Array<{ action: string; payload: unknown }>; answers: Record<string, Answer[]> } }

/** What each request of an action sent, in order. */
export const sent = (page: Page, action: string) =>
  page.evaluate((name) => (window as unknown as Fake).fake.calls.filter((call) => call.action === name).map((call) => call.payload), action)

/** How the next requests of an action behave, in order. */
export const answer = (page: Page, action: string, ...answers: Answer[]) =>
  page.evaluate(([name, list]) => void ((window as unknown as Fake).fake.answers[name] = list), [action, answers] as const)

/** The dialog in front, or the one with this name. */
export const dialog = (page: Page, name?: string) => page.getByRole('dialog', name ? { name } : {})

/** The message under a field. The same text is in a live region for screen readers, which is not looked at here. */
export const fieldMessage = (box: Locator, message: string) => box.locator('[data-part="help"]').getByText(message, { exact: true })

/** The text a select shows for its value. */
export const chosen = (box: Locator, label: string) => box.getByText(label, { exact: true }).filter({ visible: true })

export async function choose(page: Page, field: Locator, option: string) {
  await field.click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

export async function pickDay(page: Page, field: Locator, day: string) {
  await field.click()
  await page.getByRole('gridcell', { name: day }).click()
}

/** Two presses of the mouse at one place, without waiting for the button to be ready again. */
export async function doubleClick(page: Page, button: Locator) {
  const box = (await button.boundingBox())!
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
}

/** Long enough for a request that should not be there to show up. */
export const settle = (page: Page) => page.waitForTimeout(300)

/** Errors that no code of the page caught. Every spec expects none. */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return () => expect(errors).toEqual([])
}
