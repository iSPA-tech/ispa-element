import { expect, type Page } from '@playwright/test'

// Danger rows come first, a flag reads "!", the cap holds, and an empty list renders no panel.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    const panels = page.getByTestId('attention-panel')
    await expect(panels).toHaveCount(2)
    const counts = await panels.first().getByTestId('attention-count').allTextContents()
    expect(counts.map((c) => c.trim())).toEqual(['!', '27', '12', '4', '2'])
    await expect(panels.nth(1).getByRole('listitem')).toHaveCount(2)
  },
  async (page) => {
    await expect(page.getByRole('link', { name: 'Check backups' }).first()).toHaveAttribute('href', '/blade/stat-tile/basic.html')
    await expect(page.getByText('Tokens never expire').first()).toBeVisible()
  },
]
