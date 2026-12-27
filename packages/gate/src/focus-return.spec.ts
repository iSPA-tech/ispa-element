import { expect, test, type Page } from '@playwright/test'

// Where the focus goes when a dialog closes and the control that opened it is gone: a menu item, or a button in a panel that has closed.
// Only a real browser refuses the focus there. The pages are apps/docs/src/behaviour/focus-return* and
// packages/astro/test/behaviour/src/pages/focus-return.astro. It runs with `gate:stacked-modal`.

const pages: Record<string, string> = {
  vue: '/behaviour.html?page=vue-focus-return',
  react: '/behaviour.html?page=react-focus-return',
  svelte: '/behaviour.html?page=svelte-focus-return',
  html: '/behaviour.html?page=html-focus-return',
  blade: '/blade/behaviour/focus-return.html?page=blade',
  astro: '/astro-behaviour/focus-return.html?page=astro',
}
/** The adapters with a dropdown, a menu and a confirm that a script calls. */
const MENUS = ['vue', 'blade']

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
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true })
/** Everything that was on its way (a render, the `close` event, a frame) has arrived. */
const settle = (page: Page) => page.waitForTimeout(150)

async function open(page: Page, adapter: string) {
  await page.goto(pages[adapter]!)
  await expect(button(page, 'Inside')).toBeVisible()
  if (adapter === 'svelte') await page.evaluate(() => customElements.whenDefined('ispa-dialog').then(() => undefined))
}
async function closeDialog(page: Page, by: 'Escape' | 'OK' = 'Escape') {
  await expect(dialog(page, 'Dialog')).toBeVisible()
  await settle(page)
  if (by === 'Escape') await page.keyboard.press('Escape')
  else await dialog(page, 'Dialog').getByRole('button', { name: 'OK', exact: true }).click()
  await expect(dialog(page, 'Dialog')).toBeHidden()
  await settle(page)
}

for (const adapter of Object.keys(pages)) {
  test.describe(`${adapter}: the dialog was opened from a panel that is closed`, () => {
    test.beforeEach(({ page }) => open(page, adapter))

    if (MENUS.includes(adapter)) {
      for (const by of ['mouse', 'keyboard'] as const)
        test(`${adapter} menu item by ${by}: the focus goes back to the button of the menu`, async ({ page }) => {
          const item = page.getByRole('menuitem', { name: 'Open dialog' })
          if (by === 'mouse') {
            await button(page, 'Menu').click()
            await item.click()
          } else {
            await button(page, 'Menu').focus()
            await page.keyboard.press('Enter')
            await expect(item).toBeFocused()
            await page.keyboard.press('Enter')
          }
          await closeDialog(page)
          await expect(button(page, 'Menu')).toBeFocused()
          await expect(item).toBeHidden()
        })

      test(`${adapter} menu item that asks with a confirm: the focus goes back to the button of the menu`, async ({ page }) => {
        await button(page, 'Menu').click()
        await page.getByRole('menuitem', { name: 'Ask' }).click()
        const question = page.locator('dialog:modal', { hasText: 'Sure?' })
        await expect(question).toBeVisible()
        await settle(page)
        await question.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(question).toHaveCount(0)
        await settle(page)
        await expect(button(page, 'Menu')).toBeFocused()
      })

      test(`${adapter} menu of a right click: the focus goes back to the control that was clicked`, async ({ page }) => {
        await button(page, 'Context').click({ button: 'right' })
        await page.getByRole('menuitem', { name: 'Open dialog' }).click()
        await closeDialog(page)
        await expect(button(page, 'Context')).toBeFocused()
      })
    }

    test(`${adapter} button in a popover that closes: the focus goes back to the button of the popover`, async ({ page }) => {
      await button(page, 'Panel').click()
      await button(page, 'Close and open').click()
      await closeDialog(page)
      await expect(button(page, 'Panel')).toBeFocused()
    })

    test(`${adapter} button in a popover that nobody closes: the focus is back there, or on the button of the popover`, async ({ page }) => {
      await button(page, 'Panel').click()
      const inside = button(page, 'Open over it')
      await inside.click()
      await closeDialog(page, 'OK')
      // The browser closes a native popover under a dialog, and a press in the dialog is one outside the others.
      await expect((await inside.isVisible()) ? inside : button(page, 'Panel')).toBeFocused()
    })

    test(`${adapter} OK of a popconfirm: the focus goes back to the button that asked`, async ({ page }) => {
      await button(page, 'Question').click()
      await page.getByRole('dialog', { name: 'Really?' }).getByRole('button', { name: 'OK', exact: true }).click()
      await closeDialog(page)
      await expect(button(page, 'Question')).toBeFocused()
    })
  })
}
