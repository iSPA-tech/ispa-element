// Screenshots at 390 and 1280 px, light and dark, put on contact sheets. Run with `SHOTS=<folder> npx playwright test shots`.
import { expect, test, type Page } from '@playwright/test'

const folder = process.env.SHOTS

/** The state in which each pattern does its work. */
const work: Record<string, (page: Page) => Promise<unknown>> = {
  'create-edit-dialog': (page) => page.getByRole('button', { name: 'Edit Ada Sample' }).click(),
  'search-filters-url': async () => {},
  'server-pagination': async () => {},
  'confirm-delete': (page) => page.getByRole('button', { name: 'Delete Ada Sample' }).click(),
  'remote-select': async () => {},
  'bulk-selection': (page) => page.getByRole('checkbox').nth(1).check(),
  'server-errors': async (page) => {
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada')
    await page.getByRole('textbox', { name: 'Email' }).fill('taken@example.test')
    await page.getByRole('button', { name: 'Save' }).click()
  },
  'list-states': async () => {},
  'status-badge': async () => {},
  login: (page) => page.getByRole('button', { name: 'Sign in' }).click(),
  'date-range-filter': async () => {},
  'file-upload': async () => {},
}
const added: typeof work = {
  'editable-cell': async (page) => {
    await page.evaluate(() => void ((window as any).fake.fail.save = 'down'))
    await page.getByRole('button', { name: 'Edit name of Ada Sample' }).click()
    await page.getByRole('textbox', { name: /^name of/ }).fill('Ada Changed')
    await page.getByRole('textbox', { name: /^name of/ }).press('Enter')
  },
  'cascading-select': async (page) => {
    await page.getByRole('combobox', { name: 'Country' }).press('ArrowDown')
    await page.getByRole('option', { name: 'Vietnam' }).click()
    await page.waitForTimeout(200)
    await page.getByRole('combobox', { name: 'City' }).press('ArrowDown')
  },
  'multi-step-form': async (page) => {
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada')
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.test')
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByRole('button', { name: 'Next' }).click()
  },
  'unsaved-changes': async (page) => {
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada Changed')
    await page.getByRole('button', { name: 'Back to list' }).click()
  },
  'audit-history': async () => {},
  'dashboard-statistics': async () => {},
  'permissions-matrix': (page) => page.getByRole('checkbox', { name: 'People: Invite for Viewer' }).check(),
  'responsive-admin-page': async (page) => {
    if (page.viewportSize()!.width < 1024) await page.getByRole('button', { name: 'Menu' }).click()
  },
}
const query: Record<string, string> = { 'list-states': '&down=load', 'dashboard-statistics': '&down=figure-blocked' }
const blade = ['status-badge', 'login-failed', 'confirm-delete', 'server-pagination', 'server-pagination-past', 'server-errors']

async function people(page: Page) {
  if (page.viewportSize()!.width < 1024) await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: 'People' }).click()
}

async function failOne(page: Page) {
  await page.getByRole('button', { name: 'Send INV-1041' }).click()
  await page.getByRole('button', { name: 'Send INV-1042' }).click()
}

async function exporting(page: Page) {
  await page.getByRole('button', { name: 'Export people' }).click()
  await page.waitForTimeout(1500)
}

async function wrongPassword(page: Page) {
  await page.getByRole('textbox', { name: 'Current password' }).fill('wrong-password')
  await page.getByRole('textbox', { name: 'New password', exact: true }).fill('a-longer-password')
  await page.getByRole('textbox', { name: 'New password again' }).fill('a-longer-password')
  await page.getByRole('button', { name: 'Change password' }).click()
}

async function uploadOne(page: Page) {
  for (const name of ['contract-2026.pdf', 'photo.png']) {
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Choose files' }).click()
    await (await chooser).setFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.alloc(10) })
    if (name === 'photo.png') await page.evaluate(() => void ((window as any).fake.delay.upload = 5000))
    await page.waitForTimeout(500)
  }
}

// The patterns of 2026.12: `[label, address, act]`.
const v46: [string, string, ((page: Page) => Promise<unknown>)?][] = [
  ['vue / responsive-admin-page', 'vue.html?pattern=responsive-admin-page', people],
  ['react / responsive-admin-page', 'react.html?pattern=responsive-admin-page', people],
  ['blade / responsive-admin-page', 'public-blade/responsive-admin-page.html?'],
  ['vue / retry-operation', 'vue.html?pattern=retry-operation', failOne],
  ['react / retry-operation', 'react.html?pattern=retry-operation', failOne],
  ['vue / no-access', 'vue.html?pattern=no-access-and-error'],
  ['react / server-error', 'react.html?pattern=no-access-and-error&status=500'],
  ['blade / no-access-and-error-500', 'public-blade/no-access-and-error-500.html?'],
  ['vue / background-progress', 'vue.html?pattern=background-progress&job=20000', exporting],
  ['react / background-progress', 'react.html?pattern=background-progress&job=800', exporting],
  ['vue / account-settings', 'vue.html?pattern=account-settings'],
  ['react / account-settings', 'react.html?pattern=account-settings', wrongPassword],
  ['vue / activity-list', 'vue.html?pattern=activity-list'],
  ['react / activity-list', 'react.html?pattern=activity-list', (page) => page.getByRole('button', { name: 'Show as table' }).click()],
  ['vue / file-upload', 'vue.html?pattern=file-upload', uploadOne],
  ['react / file-upload', 'react.html?pattern=file-upload', uploadOne],
  ['blade / search-filters-url', 'public-blade/search-filters-url.html?'],
  ['blade / list-states-failed', 'public-blade/list-states-failed.html?'],
  ['blade / unsaved-changes', 'public-blade/unsaved-changes.html?', (page) => page.getByRole('textbox', { name: 'Name' }).pressSequentially(' x')],
  ['vue / responsive-admin-page (menu)', 'vue.html?pattern=responsive-admin-page', async (page) => {
    await page.getByRole('button', { name: page.viewportSize()!.width < 1024 ? 'Menu' : 'Collapse sidebar', exact: true }).click()
  }],
]
for (const width of [390, 1280]) {
  for (const dark of [false, true]) {
    test(`contact-v46-${width}${dark ? '-dark' : ''}`, async ({ page, context }) => {
      test.skip(!folder, 'screenshots are taken on demand')
      test.setTimeout(180_000)
      const shots: { name: string; data: string }[] = []
      await page.setViewportSize({ width, height: width === 390 ? 640 : 640 })
      for (const [name, address, act] of v46.filter(([name]) => !process.env.ONLY || name.includes(process.env.ONLY))) {
        await page.goto(`/${address}${dark ? '&dark' : ''}`)
        await page.evaluate(() => localStorage.clear())
        await page.reload()
        await page.waitForTimeout(400)
        await act?.(page)
        await page.waitForTimeout(500)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect.soft(overflow, `${name} at ${width}`).toBeLessThanOrEqual(0)
        shots.push({ name, data: (await page.screenshot({ fullPage: !!process.env.FULL })).toString('base64') })
      }
      const sheet = await context.newPage()
      const columns = width === 390 ? 4 : 2
      const cell = width === 390 ? 390 : 800
      await sheet.setViewportSize({ width: columns * cell, height: 600 })
      await sheet.setContent(
        `<body style="margin:0;background:#888;font:14px sans-serif;display:grid;grid-template-columns:repeat(${columns},${cell}px)">${shots
          .map((s) => `<figure style="margin:0;border:1px solid #888;background:#fff"><figcaption style="background:#222;color:#fff;padding:4px 8px">${s.name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${s.data}"></figure>`)
          .join('')}</body>`,
      )
      await sheet.screenshot({ path: `${folder}/${process.env.ONLY ? `${process.env.ONLY}-` : ''}v46-${width}${dark ? '-dark' : ''}.jpg`, fullPage: true, type: 'jpeg', quality: 70 })
    })
  }
}

test.skip(!folder, 'screenshots are taken on demand')
for (const [prefix, patterns] of [['contact', work], ['contact-new', added]] as const) {
  for (const width of [390, 1280]) {
    for (const dark of [false, true]) {
      const name = `${prefix}-${width}${dark ? '-dark' : ''}`
      test(name, async ({ page, context }) => {
        test.setTimeout(180_000)
        const shots: { name: string; data: string }[] = []
        const shoot = async (label: string) => {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
          expect.soft(overflow, `${label} at ${width}`).toBeLessThanOrEqual(0)
          shots.push({ name: label, data: (await page.screenshot()).toString('base64') })
        }
        await page.setViewportSize({ width, height: width === 390 ? 640 : 720 })
        for (const adapter of ['vue', 'react']) {
          for (const [pattern, act] of Object.entries(patterns)) {
            await page.goto(`/${adapter}.html?pattern=${pattern}${query[pattern] ?? ''}${dark ? '&dark' : ''}`)
            await page.waitForTimeout(400)
            await act(page)
            await page.waitForTimeout(500)
            await shoot(`${adapter} / ${pattern}`)
          }
        }
        for (const each of prefix === 'contact' ? blade : []) {
          const params = [each === 'server-pagination' ? 'page=2' : '', dark ? 'dark' : ''].filter(Boolean).join('&')
          await page.goto(`/public-blade/${each}.html${params ? `?${params}` : ''}`)
          await page.waitForTimeout(500)
          if (each === 'confirm-delete') await page.getByRole('button', { name: 'Delete Ada Sample' }).click()
          await page.waitForTimeout(300)
          await shoot(`blade / ${each}`)
        }
        const sheet = await context.newPage()
        const columns = width === 390 ? (prefix === 'contact' ? 6 : 4) : prefix === 'contact' ? 3 : 2
        const cell = width === 390 ? 390 : 640
        await sheet.setViewportSize({ width: columns * cell, height: 800 })
        await sheet.setContent(
          `<body style="margin:0;background:#888;font:14px sans-serif;display:grid;grid-template-columns:repeat(${columns},${cell}px)">${shots
            .map((s) => `<figure style="margin:0;border:1px solid #888;background:#fff"><figcaption style="background:#222;color:#fff;padding:4px 8px">${s.name}</figcaption><img style="display:block;width:100%" src="data:image/png;base64,${s.data}"></figure>`)
            .join('')}</body>`,
        )
        await sheet.screenshot({ path: `${folder}/${name}.jpg`, fullPage: true, type: 'jpeg', quality: 70 })
      })
    }
  }
}
