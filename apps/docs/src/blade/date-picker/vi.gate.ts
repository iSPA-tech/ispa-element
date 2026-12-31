import { expect, type Page } from '@playwright/test'

/** Scripted actions for the Vietnamese page: day-first text, Vietnamese month and weekday names, and the ISO value. */
export const gateActions = [
  async (page: Page) => {
    const hen = page.getByTestId('hen')
    // The first render already shows the day first, and the placeholder and the labels are in Vietnamese.
    await expect(hen).toHaveValue('14/12/2026')
    await hen.click()
    await expect(page.getByRole('dialog', { name: 'Lịch' })).toBeVisible()
    // Month and weekday names come from Intl with the page language.
    await expect(page.locator('[data-part="month"]:visible')).toHaveText('Tháng 12')
    // The button is named after the year that it shows; what it does is the description.
    await expect(page.getByRole('button', { name: '2026', exact: true })).toHaveAttribute('title', 'Chọn năm')
    const weekdays = await page.locator('[data-part="weekday"]').allTextContents()
    expect(weekdays).toHaveLength(7)
    expect(weekdays).toContain('CN')
    expect(weekdays).toContain('Thứ 2')
    await expect(page.getByRole('button', { name: 'Tháng trước' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Hôm nay' })).toBeVisible()
    // Choosing a day writes it day first and keeps the ISO value for the page.
    await page.locator('[role="gridcell"][data-date="2026-12-20"]:visible').click()
    await expect(hen).toHaveValue('20/12/2026')
    await expect(page.getByTestId('hen-value')).toHaveText('Ngày hẹn: 2026-12-20')
    // The month grid lists the Vietnamese month names.
    await hen.click()
    await page.locator('[data-part="month"]:visible').click()
    await expect(page.locator('[role="gridcell"]:visible').first()).toHaveText('Tháng 1')
  },
]
