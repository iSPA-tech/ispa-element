import { expect, type Page } from '@playwright/test'

const HEIGHTS = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const item = (page: Page, label: string) => page.getByRole('treeitem', { name: label, exact: true })

/** Scripted actions for the gate on the server-rendered cascader (Alpine has replaced the native select): the keyboard through the columns, the pointer, search, several paths, and footprint. */
export const gateActions = [
  // The keyboard: open on the chosen path, move, Enter chooses a leaf and the focus stays in the field.
  async (page: Page) => {
    const city = page.getByTestId('city')
    await city.focus()
    await page.keyboard.press('ArrowDown')
    await expect(city).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator(`#${await city.getAttribute('aria-activedescendant')}`)).toHaveText('Sơn Trà')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('city-value')).toHaveText('Area: 2 > 21')
    await expect(city).toHaveAttribute('aria-expanded', 'false')
    await expect(city).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('city-value')).toHaveText('Area: 2 > 21')
    await expect(city).toBeFocused()
  },
  // The pointer: a branch opens its column, change-on-select chooses it too, a leaf closes the menu.
  async (page: Page) => {
    await page.getByTestId('city').click()
    await item(page, 'Hà Nội').click()
    await expect(page.getByTestId('city-value')).toHaveText('Area: 1')
    await expect(item(page, 'Ba Đình')).toBeVisible()
    await expect(item(page, 'Cầu Giấy')).toHaveAttribute('aria-disabled', 'true')
    await item(page, 'Đống Đa').click()
    await expect(page.getByTestId('city-value')).toHaveText('Area: 1 > 13')
    await expect(page.getByRole('tree')).toHaveCount(0)
  },
  // Search lists whole paths; Enter chooses the first.
  async (page: Page) => {
    const search = page.getByTestId('search')
    await search.fill('sơn')
    await expect(page.getByRole('option')).toHaveText(['Đà Nẵng / Sơn Trà'])
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('search-value')).toHaveText('Found: 2 > 22')
    await expect(page.locator('.i-cascader', { has: search }).locator('[data-part="value"]')).toHaveText('Đà Nẵng / Sơn Trà')
    await search.fill('zzz')
    await expect(page.locator('[data-part="empty"]:visible')).toHaveText('No data')
    await page.keyboard.press('Escape')
  },
  // Several paths: a full branch is reported as the branch; tags show the paths.
  async (page: Page) => {
    const many = page.getByTestId('many')
    await many.click()
    await item(page, 'Đà Nẵng').click()
    await item(page, 'Hải Châu').locator('[data-part="checkbox"]').click()
    await item(page, 'Sơn Trà').locator('[data-part="checkbox"]').click()
    await expect(page.getByTestId('many-value')).toHaveText('Areas: 2')
    await item(page, 'Huế').locator('[data-part="checkbox"]').click()
    await expect(page.getByTestId('many-value')).toHaveText('Areas: 2 | 3')
    await expect(page.locator('.i-cascader', { has: many }).locator('[data-part="tag"]')).toHaveText(['Đà Nẵng', 'Huế'])
    await page.keyboard.press('Escape')
    await many.focus()
    await page.keyboard.press('Backspace')
    await expect(page.getByTestId('many-value')).toHaveText('Areas: 2')
  },
  // Footprint: a cascader is as tall as the input and the button of the same size.
  async (page: Page) => {
    for (const [size, height] of Object.entries(HEIGHTS)) {
      const row = page.locator(`[data-row="${size}"]`)
      expect((await row.locator('.i-cascader').boundingBox())?.height, `cascader ${size}`).toBe(height)
      expect((await row.locator('.i-input').boundingBox())?.height, `input ${size}`).toBe(height)
      expect((await row.getByRole('button', { name: 'Save' }).boundingBox())?.height, `button ${size}`).toBe(height)
    }
  },
]
