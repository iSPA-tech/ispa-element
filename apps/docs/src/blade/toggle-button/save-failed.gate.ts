import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // The name is constant, so it can be used before and after the press.
    const save = page.getByRole('button', { name: 'Save post' })
    await expect(save).toHaveAttribute('aria-pressed', 'false')
    await save.click()
    // It flips at once and is busy while the save runs; a second press is ignored.
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await expect(save).toHaveAttribute('aria-busy', 'true')
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    // The save is refused and the page puts the button back.
    await expect(save).toHaveAttribute('aria-pressed', 'false')
    await expect(save).not.toHaveAttribute('aria-busy', 'true')
    await expect(page.getByText('Not saved', { exact: true })).toBeVisible()
  },
]
