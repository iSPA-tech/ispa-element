import { expect, type Page } from '@playwright/test'

// The gate runs offline. The page of the third example is a made-up address that the gate answers itself,
// so no example reaches another host.
const FIXTURE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Course calendar</title></head><body><p>Course calendar fixture</p></body></html>'
const serveFixture = (page: Page) =>
  page.route('https://embed.example.test/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: FIXTURE }))

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Nothing is a frame yet: the video and the map are facades with a button, the map also has its plain link.
    await expect(page.locator('iframe')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Play video: Welcome film' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show map: Our campus' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=Hue%20Citadel')
  },
  async (page) => {
    await serveFixture(page)
    const box = page.locator('[data-part="box"]').nth(2)
    // The place of the box in the document: the page may scroll when the button is pressed, the box must not move.
    const place = () => box.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, width: r.width, height: r.height } })
    const before = await place()
    await page.getByRole('button', { name: 'Show content: Course calendar' }).click()
    // The frame has taken the place of the facade inside the same box, so nothing shifts, and has the focus.
    const frame = box.locator('iframe')
    await expect(frame).toHaveAttribute('title', 'Course calendar')
    await expect(frame).toBeFocused()
    await expect(page.frameLocator('iframe[title="Course calendar"]').getByText('Course calendar fixture')).toBeVisible()
    expect(await place()).toEqual(before)
    await expect(page.locator('iframe')).toHaveCount(1)
  },
]
