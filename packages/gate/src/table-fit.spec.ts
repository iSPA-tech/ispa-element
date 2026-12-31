import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// A table that fits its box (`stack` and `fold`), in the adapters that have it. The width that counts is that of the box, not of the window.
const urlOf = (adapter: string, query = '') => (adapter === 'blade' ? '/blade/behaviour/table-fit.html' : `/behaviour.html?page=${adapter}-table-fit${query}`)
const WIDTHS = [320, 360, 390, 430, 600, 768, 1024, 1280, 1440]
const ADAPTERS = ['vue', 'react', 'blade']

async function open(page: Page, adapter: string, query = '') {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto(urlOf(adapter, query))
  await expect(page.locator('#box table')).toBeVisible()
}
async function resize(page: Page, width: number) {
  await page.evaluate((value) => {
    const { setWidth } = window as unknown as { setWidth?: (value: number) => void }
    if (setWidth) setWidth(value)
    else document.getElementById('box')!.style.width = `${value}px`
  }, width)
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
}
const shape = (page: Page) =>
  page.evaluate(() => {
    const box = document.getElementById('box')!
    const table = box.querySelector('table')!
    const row = table.tBodies[0]!.rows[0]!
    const top = (cell: HTMLElement) => Math.round(cell.getBoundingClientRect().top)
    const cells = [...row.cells].slice(1)
    const scroll = table.closest<HTMLElement>('.overflow-x-auto, .ispa-table')!
    return {
      display: getComputedStyle(table).display,
      over: scroll.scrollWidth - scroll.clientWidth,
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      below: cells.filter((cell) => cell.offsetHeight > 0 && top(cell) > top(cells[0]!) + 4).map((cell) => cell.dataset.label ?? cell.textContent!.trim()),
      labels: cells.map((cell) => getComputedStyle(cell, '::before').content),
    }
  })

for (const adapter of ADAPTERS) {
  test(`${adapter}: a table, folded columns and stacked records, each from the width of the box`, async ({ page }) => {
    await open(page, adapter)
    for (const width of WIDTHS) {
      await resize(page, width)
      const at = await shape(page)
      expect(at.display, `${width}`).toBe(width < 576 ? 'block' : width < 992 ? 'grid' : 'table')
      expect(at.page, `${width}: the page does not scroll sideways`).toBe(0)
      if (width < 576 || width >= 768) expect(at.over, `${width}: nothing is outside the box`).toBeLessThanOrEqual(0)
      if (width >= 992) expect(at.below, `${width}`).toEqual([])
      else if (width >= 768) expect(at.below, `${width}`).toEqual(['Category'])
      // The third row has no note, and neither has the first: an empty value takes no line.
      else if (width < 576) expect(at.below, `${width}`).toEqual(['Reader', 'Category', 'Fecha de devolución prevista', 'Copies', 'Renew 1Return 1'].map((text) => (adapter === 'blade' ? expect.stringMatching(text.replace('Renew 1Return 1', 'Renew 1\\s*Return 1')) : text)))
    }
  })

  test(`${adapter}: a resize keeps the choice, the order, the page, the text typed and the focus, and draws nothing twice`, async ({ page }) => {
    await open(page, adapter)
    await resize(page, 1280)
    await page.locator('tbody input[type=checkbox]').first().click()
    // In Blade the sort is a link that asks the server.
    if (adapter !== 'blade') await page.getByRole('button', { name: /^Book/ }).click()
    await page.getByLabel('Copies 1', { exact: true }).fill('42')
    const state = () =>
      page.evaluate(() => ({
        chosen: [...document.querySelectorAll('tr[aria-selected=true]')].length,
        order: [...document.querySelectorAll('tbody a')].map((link) => link.textContent),
        fields: [...new FormData(document.querySelector<HTMLFormElement>('#form')!).entries()].filter(([name]) => name.startsWith('copies')),
        buttons: document.querySelectorAll('tbody button').length,
        focus: document.activeElement?.getAttribute('aria-label'),
      }))
    const before = await state()
    expect(before.fields).toContainEqual(['copies-1', '42'])
    expect(before.fields).toHaveLength(2)
    expect(before.chosen).toBe(1)
    expect(before.focus).toBe('Copies 1')
    for (const width of [900, 700, 380, 320, 380, 700, 900, 1280]) {
      await resize(page, width)
      expect(await state(), `${width}`).toEqual(before)
    }
  })

  test(`${adapter}: stacked, Tab reaches the choice, the sort buttons and every control once, in reading order`, async ({ page, browserName }) => {
    await open(page, adapter)
    await resize(page, 360)
    await page.getByRole('button', { name: 'Before' }).focus()
    const stops: Array<{ name: string; top: number; seen: boolean }> = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
      const stop = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        const box = el.getBoundingClientRect()
        return { name: el.getAttribute('aria-label') ?? (el.textContent!.trim() || el.closest('th')?.textContent?.trim() || ''), top: Math.round(box.top), seen: box.width > 2 && box.height > 2 }
      })
      if (stop.name === 'After') break
      stops.push(stop)
    }
    const names = stops.map((stop) => stop.name).join(' | ')
    expect(names).toMatch(/Select all \| .*Book.* \| .*Fecha.* \| Select row.* \| Dế Mèn.* \| Copies 1 \| Renew 1 \| Return 1 \| Select row.* \| El ingenioso.* \| Copies 2 \| Renew 2 \| Return 2/)
    expect(stops.filter((stop) => !stop.seen)).toEqual([])
    await page.getByRole('button', { name: 'Renew 2' }).click()
    await expect(page.locator('#clicked')).toHaveText('renew 2')
  })

  test(`${adapter}: a screen reader still gets a named table with columns, rows and cells, and axe finds nothing`, async ({ page }) => {
    await open(page, adapter)
    for (const width of [360, 800, 1280]) {
      await resize(page, width)
      const table = page.getByRole('table', { name: 'Loans' })
      await expect(table).toHaveCount(1)
      await expect(table.getByRole('columnheader', { name: /Reader/ })).toHaveCount(1)
      await expect(table.getByRole('row')).toHaveCount(3)
      await expect(table.getByRole('cell', { name: /Nguyễn Thị Phương Thảo/ })).toHaveCount(1)
      const { violations } = await new AxeBuilder({ page }).include('#box').analyze()
      expect(violations.map((v) => `${width} ${v.id}: ${v.nodes[0]!.html}`)).toEqual([])
    }
  })
}

for (const adapter of ['vue', 'react']) {
  test(`${adapter}: without the props nothing changes, whatever the width`, async ({ page }) => {
    await open(page, adapter, '&plain')
    for (const width of [360, 800]) {
      await resize(page, width)
      expect((await shape(page)).display).toBe('table')
    }
    expect(await page.locator('#box').evaluate((el) => el.querySelectorAll('[role=table], [role=cell], [data-label]').length)).toBe(0)
  })
  test(`${adapter}: the empty and the loading state fit a narrow box`, async ({ page }) => {
    for (const query of ['&empty', '&loading', '&empty&loading', '&bare']) {
      await open(page, adapter, query)
      await resize(page, 320)
      const { over, page: wide } = await page.evaluate(() => {
        const table = document.querySelector<HTMLElement>('#box table')!
        return { over: table.scrollWidth - document.getElementById('box')!.clientWidth, page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
      })
      expect([over, wide], query).toEqual([0, 0])
    }
  })
}
test('vue: an expanded row and the button that opens it fit a stacked record', async ({ page }) => {
  await open(page, 'vue', '&expand')
  await resize(page, 340)
  await page.getByRole('button', { name: /^Expand row/ }).first().click()
  await expect(page.getByText('More about Nguyễn')).toBeVisible()
  await resize(page, 800)
  await expect(page.getByText('More about Nguyễn')).toBeVisible()
  expect((await shape(page)).page).toBe(0)
})
