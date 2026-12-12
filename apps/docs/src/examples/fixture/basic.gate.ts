import type { Page } from '@playwright/test'

// Scripted interactions for the reduced-motion check. Lives beside the .vue file because the gate runs in Node
// and cannot import a .vue module.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Toggle box' }).click()
  },
]
