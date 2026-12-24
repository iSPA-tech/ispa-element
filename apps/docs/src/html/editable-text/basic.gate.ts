import { expect, type Page } from '@playwright/test'

const projectFields = (page: Page) => page.locator('ispa-editable-text').first()

// Edit and Escape, edit and Enter (with a save that takes a moment), a refused save, an empty text, and a title with no
// save step. The focus goes back to the pencil each time the field closes.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const root = projectFields(page)
    await page.getByRole('button', { name: 'Edit Project name' }).click()
    const input = page.getByRole('textbox', { name: 'Project name' })
    await expect(input).toBeFocused()
    await input.fill('Autumn campaign')
    await page.keyboard.press('Escape')
    await expect(root).toHaveAttribute('data-state', 'display')
    await expect(page.getByRole('button', { name: 'Edit Project name' })).toBeFocused()
    await expect(root.locator('.ispa-editable-text__text')).toHaveText('Spring campaign')
  },
  async (page) => {
    const root = projectFields(page)
    await page.getByRole('button', { name: 'Edit Project name' }).click()
    await page.getByRole('textbox', { name: 'Project name' }).fill('Summer campaign')
    await page.keyboard.press('Enter')
    await expect(root).toHaveAttribute('data-state', 'saving')
    await expect(page.getByRole('textbox', { name: 'Project name' })).not.toBeEditable()
    await expect(root).toHaveAttribute('data-state', 'display')
    await expect(root.locator('.ispa-editable-text__text')).toHaveText('Summer campaign')
    await expect(page.getByRole('button', { name: 'Edit Project name' })).toBeFocused()
  },
  async (page) => {
    const root = projectFields(page)
    await page.getByRole('button', { name: 'Edit Project name' }).click()
    const input = page.getByRole('textbox', { name: 'Project name' })
    await input.fill('The name is taken')
    await page.keyboard.press('Enter')
    await expect(root.getByRole('alert')).toHaveText('That name is already taken')
    await expect(root).toHaveAttribute('data-state', 'editing')
    await expect(input).toHaveValue('The name is taken')
    await expect(input).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(root.locator('.ispa-editable-text__text')).toHaveText('Summer campaign')
  },
  async (page) => {
    const root = projectFields(page)
    await page.getByRole('button', { name: 'Edit Project name' }).click()
    await page.getByRole('textbox', { name: 'Project name' }).fill('')
    await page.keyboard.press('Enter')
    await expect(root.getByRole('alert')).toHaveText('This field cannot be empty')
    await expect(root).toHaveAttribute('data-state', 'editing')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Edit Project name' })).toBeFocused()
  },
  async (page) => {
    // A title with no save step: the text is taken at once, and the placeholder shows while it is empty.
    const title = page.locator('ispa-editable-text').nth(1)
    await expect(title.locator('.ispa-editable-text__text')).toHaveText('Untitled page')
    await page.getByRole('button', { name: 'Edit Page title' }).click()
    await page.getByRole('textbox', { name: 'Page title' }).fill('About us')
    await page.keyboard.press('Enter')
    await expect(title).toHaveAttribute('data-state', 'display')
    await expect(title.locator('.ispa-editable-text__text')).toHaveText('About us')
    await expect(page.getByRole('button', { name: 'Edit Page title' })).toBeFocused()
    // The same at 320px: the field and its two buttons share the line.
    await page.setViewportSize({ width: 320, height: 700 })
    await page.getByRole('button', { name: 'Edit Page title' }).click()
    const box = await page.getByRole('textbox', { name: 'Page title' }).boundingBox()
    const save = await title.locator('.ispa-editable-text__save').boundingBox()
    expect(Math.abs((box?.y ?? 0) - (save?.y ?? 99))).toBeLessThan(12)
    expect((await page.evaluate(() => document.documentElement.scrollWidth))).toBeLessThanOrEqual(320)
    await page.keyboard.press('Escape')
  },
]
