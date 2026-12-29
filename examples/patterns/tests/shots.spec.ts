// Screenshots at 390 and 1280 px, put on contact sheets. Run with `SHOTS=<folder> npx playwright test shots`.
import { expect, test } from '@playwright/test'

const folder = process.env.SHOTS
const patterns = ['create-edit-dialog', 'search-filters-url', 'server-pagination', 'confirm-delete', 'remote-select', 'bulk-selection', 'server-errors', 'list-states', 'status-badge', 'login', 'date-range-filter', 'file-upload']

test.skip(!folder, 'screenshots are taken on demand')
for (const width of [390, 1280]) {
  test(`contact sheet ${width}`, async ({ page, context }) => {
    test.setTimeout(120_000)
    const shots: { name: string; data: string }[] = []
    for (const adapter of ['vue', 'react']) {
      for (const pattern of patterns) {
        if (adapter === 'react' && pattern === 'file-upload') continue
        await page.setViewportSize({ width, height: width === 390 ? 640 : 720 })
        await page.goto(`/${adapter}.html?pattern=${pattern}${pattern === 'list-states' ? '&down=load' : ''}`)
        await page.waitForTimeout(400)
        // The state in which the pattern does its work.
        if (pattern === 'create-edit-dialog') await page.getByRole('button', { name: 'Edit Ada Sample' }).click()
        if (pattern === 'confirm-delete') await page.getByRole('button', { name: 'Delete Ada Sample' }).click()
        if (pattern === 'bulk-selection') await page.getByRole('checkbox').nth(1).check()
        if (pattern === 'server-errors') {
          await page.getByRole('textbox', { name: 'Name' }).fill('Ada')
          await page.getByRole('textbox', { name: 'Email' }).fill('taken@example.test')
          await page.getByRole('button', { name: 'Save' }).click()
        }
        if (pattern === 'login') await page.getByRole('button', { name: 'Sign in' }).click()
        await page.waitForTimeout(500)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect.soft(overflow, `${adapter} ${pattern} at ${width}`).toBeLessThanOrEqual(0)
        shots.push({ name: `${adapter} / ${pattern}`, data: (await page.screenshot()).toString('base64') })
      }
    }
    for (const name of ['status-badge', 'login-failed', 'confirm-delete', 'server-pagination', 'server-pagination-past', 'server-errors']) {
      await page.setViewportSize({ width, height: width === 390 ? 640 : 720 })
      await page.goto(`/public-blade/${name}.html${name === 'server-pagination' ? '?page=2' : ''}`)
      await page.waitForTimeout(500)
      if (name === 'confirm-delete') await page.getByRole('button', { name: 'Delete Ada Sample' }).click()
      await page.waitForTimeout(300)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect.soft(overflow, `blade ${name} at ${width}`).toBeLessThanOrEqual(0)
      shots.push({ name: `blade / ${name}`, data: (await page.screenshot()).toString('base64') })
    }
    const sheet = await context.newPage()
    const columns = width === 390 ? 6 : 3
    const cell = width === 390 ? 390 : 640
    await sheet.setViewportSize({ width: columns * cell, height: 800 })
    await sheet.setContent(
      `<body style="margin:0;background:#888;font:14px sans-serif;display:grid;grid-template-columns:repeat(${columns},${cell}px)">${shots
        .map((s) => `<figure style="margin:0;border:1px solid #888;background:#fff"><figcaption style="background:#222;color:#fff;padding:4px 8px">${s.name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${s.data}"></figure>`)
        .join('')}</body>`,
    )
    await sheet.screenshot({ path: `${folder}/contact-${width}.jpg`, fullPage: true, type: 'jpeg', quality: 70 })
  })
}
