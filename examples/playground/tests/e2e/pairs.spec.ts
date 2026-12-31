import { expect, test } from '@playwright/test'
import { existsSync } from 'node:fs'
import path from 'node:path'

test('the code and the preview draw the same, for every value of every control', async ({ page }) => {
  // `npm test` has just written them (tests/code.test.ts).
  expect(existsSync(path.resolve(import.meta.dirname, '../generated/cases.json')), 'run the unit tests first').toBe(true)
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://localhost:4471/tests/e2e/pairs.html')
  await page.waitForFunction(() => 'result' in window, null, { timeout: 100_000 })
  const result = await page.evaluate(() => (window as unknown as { result: { compared: number; different: string[]; empty: string[] } }).result)
  expect(result.different).toEqual([])
  expect(result.empty).toEqual([])
  expect(result.compared).toBeGreaterThan(400)
  expect(errors).toEqual([])
  console.log(`${result.compared} pairs`)
})
