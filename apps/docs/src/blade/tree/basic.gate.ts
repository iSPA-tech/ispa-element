import { expect, type Page } from '@playwright/test'

const item = (page: Page, testid: string, key: string) => page.getByTestId(testid).locator(`[role="treeitem"][data-key="${key}"]`)

/** Scripted actions for the gate: the WAI-ARIA treeview keys, checkboxes, and children that load on open. */
export const gateActions = [
  async (page: Page) => {
    const tree = page.getByTestId('files')
    await item(page, 'files', 'docs').focus()
    // One tab stop for the whole tree.
    await expect(tree.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1)
    await page.keyboard.press('ArrowRight') // open: first child
    await expect(item(page, 'files', 'docs/a')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight') // opens Archive
    await expect(item(page, 'files', 'docs/b')).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(item(page, 'files', 'docs/b/1')).toBeFocused()
    await page.keyboard.press('ArrowLeft') // to the parent
    await expect(item(page, 'files', 'docs/b')).toBeFocused()
    await page.keyboard.press('ArrowLeft') // closes it
    await expect(item(page, 'files', 'docs/b')).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('End')
    await expect(item(page, 'files', 'pics')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(item(page, 'files', 'docs')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('selected-value')).toHaveText('Selected: docs')
    await page.keyboard.press('Space')
    await expect(page.getByTestId('selected-value')).toHaveText('Selected:')
    // A disabled node is reachable but cannot be selected.
    await item(page, 'files', 'docs/c').click({ force: true })
    await expect(page.getByTestId('selected-value')).toHaveText('Selected:')
  },
  async (page: Page) => {
    await item(page, 'checks', 'docs/a').locator(':scope > [data-part="row"] [data-part="checkbox"]').click()
    await expect(page.getByTestId('checked-value')).toHaveText('Checked: docs/a')
    await expect(item(page, 'checks', 'docs')).toHaveAttribute('aria-checked', 'mixed')
    await item(page, 'checks', 'docs/b').focus()
    await page.keyboard.press('Space') // Space checks, it does not select
    await expect(page.getByTestId('checked-value')).toHaveText('Checked: docs/a, docs/b, docs/b/1')
    // The disabled Locked.pdf keeps its state, so a click on its parent clears or checks the others only.
    await item(page, 'checks', 'docs').locator(':scope > [data-part="row"] [data-part="checkbox"]').click()
    await expect(page.getByTestId('checked-value')).toHaveText('Checked:')
    await item(page, 'checks', 'docs').locator(':scope > [data-part="row"] [data-part="checkbox"]').click()
    await expect(page.getByTestId('checked-value')).toHaveText('Checked: docs/a, docs/b, docs/b/1')
  },
  async (page: Page) => {
    const province = item(page, 'load', 'p1')
    await province.locator(':scope > [data-part="row"] [data-part="switcher"]').click()
    await expect(province).toHaveAttribute('aria-busy', 'true')
    await expect(province.locator(':scope > [data-part="row"] [data-part="loading"]')).toBeVisible()
    await expect(item(page, 'load', 'p1-1')).toBeVisible()
    await expect(province).not.toHaveAttribute('aria-busy', 'true')
    await expect(item(page, 'load', 'p1-1')).toHaveAttribute('aria-level', '2')
    // Closing and opening again does not load again.
    await province.locator(':scope > [data-part="row"] [data-part="switcher"]').click()
    await province.locator(':scope > [data-part="row"] [data-part="switcher"]').click()
    await expect(page.getByTestId('load-calls')).toHaveText('Loads: 1')
  },
]
