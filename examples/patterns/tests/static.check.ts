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
