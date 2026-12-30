import { expect, test, type Locator } from '@playwright/test'

// WCAG 2.4.11: a control that gets the focus must not lie wholly behind a fixed column of a table that scrolls sideways. The browser does not know the
// column; the table tells it with `scroll-padding`. Only Vue and Blade have fixed columns.
const urlOf = (adapter: string) => (adapter === 'blade' ? '/blade/behaviour/table-fixed.html' : `/behaviour.html?page=${adapter}-table-fixed`)

/** Which part of `el` is drawn, from 0 to 1. */
const seen = (el: Locator) =>
  el.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const points = Array.from({ length: 9 }, (_, i) => box.left + (box.width * (i + 0.5)) / 9)
    return points.filter((x) => node.contains(document.elementFromPoint(x, box.top + box.height / 2))).length / points.length
  })

for (const adapter of ['vue', 'blade'])
  for (const dir of ['ltr', 'rtl'])
    for (const width of [360, 390])
      test(`${adapter} ${dir} ${width}: no control that Tab reaches is behind a fixed column, in both directions`, async ({ page, browserName }) => {
        await page.setViewportSize({ width, height: 700 })
        await page.goto(urlOf(adapter))
        await page.evaluate((value) => void (document.documentElement.dir = value), dir)
        const box = page.locator('[data-part="scroll"]')
        await expect(box).toBeVisible()
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
        const hidden: string[] = []
        const stops: string[] = []
        const moved: string[] = []
        const scrolled = () => box.evaluate((el) => el.scrollLeft)
        for (const [from, to, key] of [['Before', 'After', 'Tab'], ['After', 'Before', 'Shift+Tab']] as const) {
          await page.getByRole('button', { name: from, exact: true }).focus()
          for (let i = 0; i < 30; i++) {
            const before = await scrolled()
            // Safari goes to links only with the Option key.
            await page.keyboard.press(browserName === 'webkit' ? `Alt+${key}` : key)
            const at = page.locator(':focus')
            const name = await at.evaluate((el) => el.closest('th')?.textContent?.trim() || el.textContent?.trim() || el.getAttribute('aria-label') || el.tagName)
            if (name === to) break
            stops.push(name)
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)))
            // The criterion is "not entirely hidden", and that is what a browser gives: it does not scroll for a control that shows in part.
            if ((await seen(at)) === 0) hidden.push(`${key}: ${name}`)
            // Firefox stops at the box that scrolls, too.
            const fixed = await at.evaluate((el) => getComputedStyle(el.closest('th, td') ?? el).position === 'sticky')
            if (fixed && (await scrolled()) !== before) moved.push(`${key}: ${name}`)
          }
        }
        for (const title of ['Name', 'Email', 'Phone', 'City', 'Team', 'Joined']) expect(stops.filter((name) => name === title), title).toHaveLength(2)
        expect(hidden).toEqual([])
        // From right to left a column that is fixed to the left stands at the right end of the table, and only leaves it at the other edge.
        if (dir === 'ltr') expect(moved, 'a control in a fixed column is in sight, so the table stays where it is').toEqual([])
      })
