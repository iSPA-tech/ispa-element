import { expect, type Page } from '@playwright/test'

// A Vietnamese page: the panel words are Vietnamese, the clock is 24 hours, OK waits for a time, and the value stays HH:mm.
export const gateActions = [
  async (page: Page) => {
    const gio = page.getByTestId('gio')
    await gio.click()
    const panel = page.getByRole('dialog', { name: 'Chọn giờ' })
    await expect(panel).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Bây giờ' })).toBeVisible()
    await expect(panel.getByRole('listbox', { name: 'Giờ' })).toBeVisible()
    await expect(panel.getByRole('listbox', { name: 'Phút' })).toBeVisible()
    // 24 hour clock: no AM or PM column.
    await expect(panel.getByRole('listbox', { name: 'Sáng hoặc chiều' })).toHaveCount(0)
    const ok = panel.getByRole('button', { name: 'Đồng ý' })
    await expect(ok).toBeDisabled()
    await panel.getByRole('listbox', { name: 'Giờ' }).getByRole('option', { name: '19' }).click()
    await panel.getByRole('listbox', { name: 'Phút' }).getByRole('option', { name: '45' }).click()
    await expect(ok).toBeEnabled()
    await ok.click()
    await expect(gio).toHaveValue('19:45')
    await expect(page.getByTestId('gio-value')).toHaveText('Giờ mở cửa: 19:45')
  },
]
