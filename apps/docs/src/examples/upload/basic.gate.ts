import { expect, type Page } from '@playwright/test'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const png = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG })

/** Answer the upload endpoint, slowly enough to see the progress bar. (A failing answer would log a console error: failures are in the unit tests and in the files that exist already.) */
async function answer(page: Page) {
  await page.route('**/api/upload', async (route) => {
    const body = route.request().postDataBuffer()?.toString('latin1') ?? ''
    await new Promise((r) => setTimeout(r, 400))
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { id: 1, received: body.length > 0 } }) })
  })
}

/** Scripted actions for the gate: the keyboard opens the file dialog, progress and errors are announced, and the list works. */
export const gateActions = [
  // The drop zone is a button: Enter opens the file dialog. A chosen picture goes up, with progress, and ends done.
  async (page: Page) => {
    await answer(page)
    const zone = page.getByRole('button', { name: /Drop files here/ })
    await zone.focus()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')])
    await chooser.setFiles(png('one.png'))
    const file = page.getByTestId('photos').locator('[data-part="file"]').first()
    await expect(file).toHaveAttribute('data-status', 'uploading')
    await expect(file.getByRole('progressbar', { name: 'one.png' })).toBeVisible()
    await expect(page.locator('[role="status"]').first()).toContainText('one.png: uploading')
    await expect(file).toHaveAttribute('data-status', 'done')
    await expect(page.locator('[role="status"]').first()).toContainText('one.png: uploaded')
    await expect(page.getByTestId('photos-value')).toHaveText('Photos: one.png done')
    await expect(file.locator('[data-part="thumbnail"] img')).toBeVisible()
    const [second] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Space')])
    await second.setFiles(png('two.png'))
    await expect(page.getByTestId('photos-value')).toHaveText('Photos: one.png done, two.png done')
  },
  // Files that exist already: a link for a done file, the reason on a failed one. A file the accept list does not name is not taken.
  async (page: Page) => {
    const existing = page.getByTestId('existing')
    await expect(existing.getByRole('link', { name: 'brochure.pdf' })).toHaveAttribute('href', '/files/brochure.pdf')
    const failed = existing.locator('[data-part="file"]', { hasText: 'huge.png' })
    await expect(failed).toHaveAttribute('data-status', 'error')
    await expect(failed.locator('[data-part="status"]')).toHaveText('File is too large')
    await failed.getByRole('button', { name: 'Remove huge.png' }).click()
    await expect(existing.locator('[data-part="file"]', { hasText: 'huge.png' })).toHaveCount(0)
    await page.getByTestId('photos').locator('input[type="file"]').setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') })
    await expect(page.getByTestId('photos').locator('[data-part="file"]', { hasText: 'doc.pdf' })).toHaveCount(0)
  },
  // One file, kept for the page: a second file replaces it, and the file can be removed.
  async (page: Page) => {
    const sheet = page.getByTestId('sheet')
    await sheet.getByRole('button', { name: 'Select a file' }).focus()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')])
    await chooser.setFiles({ name: 'people.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') })
    await expect(page.getByTestId('sheet-value')).toHaveText('Sheet: people.csv waiting')
    await sheet.locator('input[type="file"]').setInputFiles({ name: 'places.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') })
    await expect(page.getByTestId('sheet-value')).toHaveText('Sheet: places.csv waiting')
    await sheet.getByRole('button', { name: 'Remove places.csv' }).click()
    await expect(page.getByTestId('sheet-value')).toHaveText('Sheet:')
  },
  // No list: the file still goes, and the live region tells.
  async (page: Page) => {
    await answer(page)
    const quick = page.getByTestId('quick')
    await quick.locator('input[type="file"]').setInputFiles(png('snap.png'))
    await expect(quick.locator('[data-part="list"]')).toHaveCount(0)
    await expect(quick.locator('[role="status"]')).toContainText('snap.png: uploading')
    await expect(page.getByTestId('quick-value')).toHaveText('Quick: snap.png done')
    await expect(quick.locator('[role="status"]')).toHaveText('snap.png: uploaded')
  },
]
