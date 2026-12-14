import { expect, type Page } from '@playwright/test'

// The OK and Cancel texts of a confirm built in JavaScript come from `<x-ispa::strings />` in the page language.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.getByRole('button', { name: 'Xóa bài viết' }).click()
    const dialog = page.getByRole('alertdialog', { name: 'Xóa bài viết này?' })
    await expect(dialog.getByRole('button', { name: 'Đồng ý' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Hủy' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Hủy' }).click()
    await expect(page.getByTestId('log')).toHaveText('Kết quả: Đã giữ lại')
  },
  async (page) => {
    await page.getByRole('button', { name: 'Xóa bài viết' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Đồng ý' }).click()
    await expect(page.getByTestId('log')).toHaveText('Kết quả: Đã xóa')
  },
]
