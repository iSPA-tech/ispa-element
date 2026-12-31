// The built pages in Chromium, with the content security policy of the documentation site.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { definitions, frameworks, write, type Framework, type Values } from '../../src/definitions'
import { cases } from '../cases'

const base = 'http://localhost:4472/showcase/playground/'

async function open(page: Page, framework: Framework, id: string, values: Values = {}, theme: 'light' | 'dark' = 'light') {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => ['error', 'warning'].includes(message.type()) && errors.push(message.text()))
  const component = definitions.find((one) => one.id === id)!
  await page.goto(`${base}${framework}.html?${write({ component, framework, values, theme })}`)
  await expect(page.locator('main > *').first()).toBeAttached()
  return errors
}
const axe = async (page: Page) => {
  await page.waitForTimeout(350)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.target.join(' ')).join(', ')}`)
}

for (const framework of frameworks) {
  for (const definition of definitions) {
    test(`${framework}: ${definition.id} takes every value`, async ({ page }) => {
      const errors = await open(page, framework, definition.id)
      expect(await axe(page), 'light').toEqual([])
      for (const values of cases(definition, framework)) {
        // As the documentation site does it. Here the page is its own parent.
        await page.evaluate((query) => window.postMessage({ playground: query }, location.origin), write({ component: definition, framework, values, theme: 'dark' }).toString())
        await page.waitForTimeout(30)
        await expect(page.locator('main > *').first()).toBeAttached()
      }
      await expect(page.locator('html')).toHaveClass('dark')
      await page.evaluate((query) => window.postMessage({ playground: query }, location.origin), write({ component: definition, framework, values: {}, theme: 'dark' }).toString())
      expect(await axe(page), 'dark').toEqual([])
      expect(errors).toEqual([])
    })
  }

  test(`${framework}: the previews work`, async ({ page }) => {
    const errors = await open(page, framework, 'select')
    const combobox = page.getByRole('combobox', { name: 'City' })
    if (framework === 'blade') {
      // A plain choice of one is a native select in Blade.
      await combobox.selectOption('Hanoi')
      await expect(combobox).toHaveValue('hanoi')
    } else {
      await combobox.click()
      await page.getByRole('option', { name: 'Hanoi' }).click()
      await expect(page.locator('main')).toContainText('Hanoi')
    }

    await open(page, framework, 'modal', { okType: 'danger' })
    await page.getByRole('button', { name: 'Rename' }).press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Rename the tag' })
    await expect(dialog).toBeVisible()
    expect(await axe(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: 'Rename' })).toBeFocused()

    await open(page, framework, 'drawer', { placement: 'left' })
    await page.getByRole('button', { name: 'Edit post' }).click()
    await expect(page.getByRole('dialog', { name: 'Edit post' })).toBeVisible()

    await open(page, framework, 'toast', { message: 'warning', duration: '0' })
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('region').getByText('The post is saved')).toBeVisible()

    await open(page, framework, 'confirm', { okType: 'danger' })
    await page.getByRole('button', { name: /Delete/ }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await page.getByRole('alertdialog').getByRole('button').last().click()
    await expect(page.getByRole('alertdialog')).toBeHidden()
    if (framework !== 'blade') await expect(page.getByText('Posts: 2')).toBeVisible()

    await open(page, framework, 'date-picker')
    await page.getByRole('textbox', { name: 'Due date' }).or(page.getByRole('combobox', { name: 'Due date' })).first().click()
    await expect(page.getByRole('gridcell').first()).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('a message from another place, or with unknown values, changes nothing', async ({ page }) => {
  await open(page, 'vue', 'button')
  await page.evaluate(() => {
    window.postMessage({ playground: 5 }, location.origin)
    window.postMessage('component=alert', location.origin)
    window.postMessage({ playground: 'component=<img src=x onerror=alert(1)>&variant="><script>' }, location.origin)
  })
  await page.waitForTimeout(100)
  await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
  await expect(page.locator('main')).toHaveText('Save')
})
