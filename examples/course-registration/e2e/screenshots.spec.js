import { openCourse, test } from './desk.js'

// Writes the pictures of the README: `npm run screenshots`.
test('desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openCourse(page, 'families', 'Vietnamese for Families')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/desktop.png' })
})

test('mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/mobile.png' })
})
