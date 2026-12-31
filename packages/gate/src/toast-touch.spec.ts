import { expect, test, type Page } from '@playwright/test'

// What stops the clock of a message: a mouse or a pen over it, also one that already rests where it appears, and the focus. A finger does not hover: a tap
// must not hold the message for ever. The clock of the page is the one of the test.

const pages = {
  'vue toast': ['/?example=toast/basic', '[data-part="toast"]'],
  'vue notification': ['/?example=notification/basic', '[data-part="notification"]'],
  'react toast': ['/react.html?example=toast/basic', '[data-part="toast"]'],
  'blade toast': ['/blade/toast/basic.html', '[data-part="toast"]'],
  'blade notification': ['/blade/notification/basic.html', '[data-part="notification"]'],
} as const

async function open(page: Page, url: string) {
  await page.clock.install()
  await page.goto(url)
  await expect(page.getByRole('button', { name: 'Info', exact: true })).toBeVisible()
  await page.clock.runFor(500)
}
/** With the keyboard, so that the pointer stays where it is. */
async function show(page: Page) {
  await page.getByRole('button', { name: 'Info', exact: true }).press('Enter')
}
async function middle(page: Page, part: string) {
  const { x, y, width, height } = (await page.locator(part).boundingBox())!
  return [x + width / 2, y + height / 2] as const
}
/** Until it has slid in and stands still. */
const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'))

test.describe('touch', () => {
  test.use({ hasTouch: true })
  test.skip(({ defaultBrowserType }) => defaultBrowserType === 'firefox', 'Playwright has no touch in Firefox')
  for (const [name, [url, part]] of Object.entries(pages))
    test(`${name}: a tap on the message does not hold it`, async ({ page }) => {
      await open(page, url)
      await show(page)
      await expect(page.locator(part)).toBeVisible()
      await settled(page)
      await page.touchscreen.tap(...(await middle(page, part)))
      await page.clock.runFor(1000)
      await expect(page.locator(part)).toBeVisible()
      await page.clock.runFor(6000)
      await expect(page.locator(part)).toHaveCount(0)
    })
})

for (const [name, [url, part]] of Object.entries(pages)) {
  test(`${name}: a mouse over it holds it until it goes, and so does the focus`, async ({ page }) => {
    await open(page, url)
    await page.mouse.move(5, 5)
    await show(page)
    await settled(page)
    await page.mouse.move(...(await middle(page, part)))
    await page.clock.runFor(60_000)
    await expect(page.locator(part)).toBeVisible()
    await page.locator(part).getByRole('button', { name: 'Dismiss' }).focus()
    await page.mouse.move(5, 5)
    await page.clock.runFor(60_000)
    await expect(page.locator(part)).toBeVisible()
    await page.getByRole('button', { name: 'Info', exact: true }).focus()
    await page.clock.runFor(6000)
    await expect(page.locator(part)).toHaveCount(0)
  })

  test(`${name}: a mouse that rests where it appears holds it`, async ({ page }) => {
    await open(page, url)
    await page.mouse.move(5, 5)
    await show(page)
    await settled(page)
    const place = await middle(page, part)
    await page.clock.runFor(8000)
    await expect(page.locator(part)).toHaveCount(0)
    await page.mouse.move(...place)
    await show(page)
    await settled(page)
    await page.waitForTimeout(300)
    await page.clock.runFor(60_000)
    await expect(page.locator(part)).toBeVisible()
  })
}
