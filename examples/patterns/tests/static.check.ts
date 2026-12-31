// Every preview that patterns.json names, opened in the build under its sub path and strict policy.
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync(new URL('../dist/patterns.json', import.meta.url), 'utf8'))

for (const pattern of catalog.patterns)
  for (const [adapter, entry] of Object.entries(pattern.adapters) as [string, { preview: string }][])
    test(`${adapter} / ${pattern.id}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      const response = await page.goto(entry.preview)
      expect(response?.status()).toBe(200)
      await page.waitForTimeout(600)
      await expect(page.locator('main')).not.toBeEmpty()
      expect(errors).toEqual([])
    })

test('a live Blade preview asks before it deletes, and says that it sends nothing', async ({ page }) => {
  await page.goto('public-blade/confirm-delete.html')
  await page.getByRole('button', { name: 'Delete Ada Sample' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'no server' })).toBeVisible()
})

test('a static Blade preview says that it is one', async ({ page }) => {
  await page.goto('public-blade/login.html')
  await expect(page.getByText('Static preview')).toBeVisible()
})

test('the Blade application shell works under the policy', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 })
  await page.goto('public-blade/responsive-admin-page.html')
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 700 })
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 700 })
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
})
