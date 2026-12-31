import { chromium } from '@playwright/test'
const [base, out, ...only] = process.argv.slice(2)
const browser = await chromium.launch()
const shots = {
  today: ['/'], courses: ['/courses'], course: ['/courses/1'], give: ['/courses/2'], students: ['/students'], student: ['/students/1'], form: ['/courses/1/edit'], sheet: ['/courses/1/sheet'],
  enrol: ['/courses/2', async (p) => { await p.getByRole('button', { name: 'Enrol a student' }).click(); await p.keyboard.type('lan'); await p.getByText('Lan Anh Phạm').first().waitFor(); await p.waitForTimeout(500) }],
  enrol2: ['/students/6', async (p) => { await p.getByRole('button', { name: 'Enrol in a course' }).click(); await p.waitForTimeout(400) }],
}
for (const [name, [path, act]] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ['light', 'dark']) {
    if (theme === 'dark' && w === 390) continue
    const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: theme, hasTouch: w === 390, isMobile: w === 390 })
    await page.addInitScript((t) => localStorage.setItem('ispa.theme', t), theme)
    page.on('pageerror', (e) => console.log(name, e.message))
    await page.goto(base + path); await page.evaluate(() => document.fonts.ready)
    await act?.(page)
    await page.screenshot({ path: `${out}/${name}-${w}-${theme}.png`, fullPage: !act })
    await page.close()
  }
}
await browser.close()
