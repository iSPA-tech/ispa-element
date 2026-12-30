// The two tables of `responsive-table` at two phone widths and on a desktop, with the keyboard and axe, for all three adapters.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

const url = (adapter: string, cards: boolean, none = false) =>
  adapter === 'blade'
    ? `/public-blade/responsive-table${cards ? '-cards' : ''}${none ? '-none' : ''}.html?a=1`
    : `/${adapter}.html?pattern=responsive-table${cards ? '&file=TableOrCards' : ''}${none ? '&none' : ''}`

async function open(page: Page, adapter: string, cards: boolean, none = false) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && !message.text().startsWith('Failed to load resource') && errors.push(message.text()))
  await page.goto(url(adapter, cards, none) + (process.env.DARK ? '&dark' : ''))
  await expect(page.getByRole('region', { name: cards ? 'People' : 'People, all columns' })).toBeVisible()
  await page.waitForTimeout(300)
  return errors
}
async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
const pageScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** The element that is drawn in the middle of `el`, or something in it: nothing lies over it. */
const onTop = (el: Locator) =>
  el.evaluate((node) => {
    const box = node.getBoundingClientRect()
    return [0.02, 0.5, 0.98].every((x) => node.contains(document.elementFromPoint(box.left + box.width * x, box.top + box.height / 2)))
  })
/** The start of `el`, where its text is, is not covered. */
const label = (el: Locator) =>
  el.evaluate((node) => {
    const box = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(box.left + 4, box.top + box.height / 2))
  })
const edits = (page: Page) => page.evaluate(() => (window as any).fake.calls.filter((c: any) => c.name === 'edit').map((c: any) => c.args))

for (const adapter of ['vue', 'react', 'blade']) {
  const role = adapter === 'blade' ? 'link' : 'button'
  const names = adapter === 'blade' ? ['Person 1', 'Person 2'] : ['Ada Sample', 'Briar Sample']
  for (const width of [360, 390, 1440]) {
    const phone = width < 768
    test.describe(`${adapter} ${width}`, () => {
      test.use({ viewport: { width, height: 800 } })

      test('the scrolling table keeps the action in view', async ({ page }) => {
        const errors = await open(page, adapter, false)
        expect(await pageScroll(page)).toBeLessThanOrEqual(0)
        await expect(page.getByRole('columnheader')).toHaveCount(5)
        const box = page.locator(adapter === 'react' ? '[data-part="container"]' : '[data-part="scroll"]')
        expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(phone)
        const action = page.getByRole(role, { name: `Edit ${names[0]}` })
        for (const left of [0, 200, 9999]) {
          await box.evaluate((el, x) => void (el.scrollLeft = x), left)
          await expect(action).toBeInViewport({ ratio: 1 })
          expect(await onTop(action), `scrolled by ${left}`).toBe(true)
        }
        // What scrolls under the fixed column does not shine through.
        expect(await page.locator('tbody tr').first().locator('td').last().evaluate((el) => getComputedStyle(el).backgroundColor)).not.toMatch(/transparent|, 0\)$/)
        await axe(page)

        // Keyboard, from the start of the page: the header that sorts, then the action of each row, none of them covered.
        const sort = page.getByRole('columnheader', { name: /Joined/ }).getByRole(role)
        // The header stands where the fixed column covers all of it. The browser does not know that column: only the scroll padding moves the header.
        await box.evaluate((el, covered) => void (el.scrollLeft = el.querySelectorAll('th')[3]!.offsetLeft + covered - el.clientWidth), adapter === 'vue' ? 130 : 84)
        if (phone) expect(await label(sort)).toBe(false)
        await page.keyboard.press('Tab')
        await expect(sort).toBeFocused()
        await expect.poll(() => label(sort)).toBe(true)
        await page.keyboard.press('Tab')
        await expect(action).toBeFocused()
        expect(await onTop(action)).toBe(true)
        await page.keyboard.press('Tab')
        await expect(page.getByRole(role, { name: `Edit ${names[1]}` })).toBeFocused()
        if (phone) {
          await box.evaluate((el) => void (el.scrollLeft = 0))
          await page.keyboard.press('ArrowRight')
          await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
        }
        if (adapter !== 'blade') {
          await page.keyboard.press('Enter')
          expect(await edits(page)).toEqual([2])
        }
        expect(errors).toEqual([])
      })

      test('the table or the cards', async ({ page }) => {
        const errors = await open(page, adapter, true)
        expect(await pageScroll(page)).toBeLessThanOrEqual(0)
        // One of the two, for the eye and for a screen reader.
        await expect(page.getByRole('table')).toHaveCount(phone ? 0 : 1)
        await expect(page.getByRole('listitem')).toHaveCount(phone ? 5 : 0)
        await expect(page.getByRole(role, { name: /^Edit / })).toHaveCount(5)
        // Nothing is lost on the card.
        for (const text of ['Email', 'Joined', 'cedar.sample-featherstonehaugh.of.the.northern.valleys@example.test']) await expect(page.getByText(text, { exact: true }).filter({ visible: true }).first()).toBeVisible()
        await axe(page)
        await page.keyboard.press('Tab')
        const first = page.getByRole(role, { name: `Edit ${names[0]}` })
        await expect(first).toBeFocused()
        if (phone) expect((await first.boundingBox())!.height).toBeGreaterThanOrEqual(36)
        await page.keyboard.press('Tab')
        await expect(page.getByRole(role, { name: `Edit ${names[1]}` })).toBeFocused()
        if (adapter !== 'blade') {
          await page.keyboard.press('Enter')
          expect(await edits(page)).toEqual([2])
        }
        await open(page, adapter, true, true)
        await expect(page.getByText(phone ? 'No people yet.' : /No data|Nothing here yet/).filter({ visible: true })).toHaveCount(1)
        expect(errors).toEqual([])
      })
    })
  }
}
