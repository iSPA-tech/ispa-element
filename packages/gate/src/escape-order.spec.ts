import { expect, test, type Page } from '@playwright/test'

// One Escape handles the topmost layer only. A panel that is open under a modal dialog waits for the next Escape; a panel inside the
// dialog on top still goes first. Only a real browser has the top layer and the inert page. The pages are
// apps/docs/src/behaviour/escape-order* and packages/astro/test/behaviour/src/pages/escape-order.astro. It runs with `gate:stacked-modal`.
// A tooltip under a dialog is not here: it closes by itself when the dialog opens.

const url = (adapter: string) =>
  adapter === 'blade' ? '/blade/behaviour/escape-order.html?page=blade' : adapter === 'astro' ? '/astro-behaviour/escape-order.html' : `/behaviour.html?page=${adapter}-escape-order`

const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Dialog', exact: true })
/** Everything that was on its way (a render, the `close` event, a frame) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)
const show = (page: Page) => page.evaluate(() => (window as unknown as { show: (open: boolean) => void }).show(true))

async function open(page: Page, adapter: string) {
  await page.goto(url(adapter))
  await expect(button(page, 'Hint')).toBeVisible()
  if (adapter === 'svelte') await page.evaluate(() => Promise.all(['ispa-dialog', 'ispa-popover', 'ispa-tooltip'].map((tag) => customElements.whenDefined(tag))).then(() => undefined))
}

type Layer = { name: string; adapters: string[]; open: (page: Page) => Promise<unknown>; panel: (page: Page) => ReturnType<Page['locator']> }
const under: Layer[] = [
  { name: 'popover', adapters: ['vue', 'react'], open: (page) => button(page, 'Panel').click(), panel: (page) => button(page, 'Open over it') },
  { name: 'popover', adapters: ['blade'], open: (page) => button(page, 'Panel').click(), panel: (page) => button(page, 'In the panel') },
  { name: 'popover', adapters: ['svelte', 'html', 'astro'], open: (page) => button(page, 'Panel').click(), panel: (page) => page.getByText('Panel text') },
  { name: 'dropdown', adapters: ['vue', 'blade'], open: (page) => button(page, 'Menu').click(), panel: (page) => page.getByRole('menuitem', { name: 'Entry' }) },
  { name: 'date picker', adapters: ['vue', 'react', 'blade'], open: (page) => page.getByRole('combobox', { name: 'Day' }).click(), panel: (page) => page.getByRole('dialog', { name: 'Calendar' }) },
  { name: 'time picker', adapters: ['vue', 'react', 'blade', 'svelte', 'html', 'astro'], open: (page) => page.getByRole('combobox', { name: 'Hour' }).click(), panel: (page) => page.getByRole('dialog', { name: 'Time' }) },
]

for (const layer of under)
  for (const adapter of layer.adapters)
    test(`${adapter}: a ${layer.name} under a dialog waits for the second Escape`, async ({ page }) => {
      await open(page, adapter)
      await layer.open(page)
      await expect(layer.panel(page)).toBeVisible()
      await show(page)
      await expect(dialog(page)).toBeVisible()
      await settle(page)
      await expect(layer.panel(page), 'still open under the dialog').toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog(page), 'the first Escape closes the dialog').toBeHidden()
      await settle(page)
      await expect(layer.panel(page), 'the first Escape leaves the panel open').toBeVisible()
      await page.keyboard.press('Escape')
      await expect(layer.panel(page), 'the second Escape closes the panel').toBeHidden()
    })

for (const adapter of ['vue', 'react'])
  test(`${adapter}: a popover inside the dialog on top still closes before the dialog, and the one under it goes last`, async ({ page }) => {
    await open(page, adapter)
    await button(page, 'Panel').click()
    await button(page, 'Open over it').click()
    await expect(dialog(page)).toBeVisible()
    // A press in the dialog is a press outside the popover under it, so the keyboard opens the one inside.
    await button(page, 'Inner').focus()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Inside the dialog')).toBeVisible()
    await settle(page)
    await page.keyboard.press('Escape')
    await expect(button(page, 'Inside the dialog')).toBeHidden()
    await expect(dialog(page)).toBeVisible()
    await expect(button(page, 'Open over it')).toBeVisible()
    await settle(page)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(button(page, 'Open over it')).toBeVisible()
    await settle(page)
    await page.keyboard.press('Escape')
    await expect(button(page, 'Open over it')).toBeHidden()
  })

for (const adapter of ['svelte', 'html', 'astro'])
  test(`${adapter}: a tooltip inside the dialog on top still closes before the dialog`, async ({ page }) => {
    await open(page, adapter)
    await show(page)
    await expect(dialog(page)).toBeVisible()
    await button(page, 'Inner').focus()
    await expect(page.getByRole('tooltip', { name: 'Inside the dialog' })).toBeVisible()
    await settle(page)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip', { name: 'Inside the dialog' })).toBeHidden()
    await expect(dialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
  })
