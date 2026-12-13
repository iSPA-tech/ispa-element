import { expect, type Page } from '@playwright/test'

/** Scripted actions for the gate: the field grows with its text up to five rows, and one row is 32px. */
export const gateActions = [
  async (page: Page) => {
    const area = page.getByTestId('grows')
    const before = (await area.boundingBox())!.height
    // Two rows of 22px plus 10px.
    expect(before).toBe(54)
    await area.fill('một\nhai\nba\nbốn')
    await expect.poll(async () => (await area.boundingBox())!.height).toBe(98)
    await area.fill('1\n2\n3\n4\n5\n6\n7\n8')
    // Capped at five rows.
    await expect.poll(async () => (await area.boundingBox())!.height).toBe(120)
  },
  async (page: Page) => {
    expect((await page.getByTestId('one-row').boundingBox())!.height).toBe(32)
  },
]
