import { expect, type Page } from '@playwright/test'

export const gateClock = '2027-01-31T20:00:00Z'
export const gateActions = {
  basic: [async (page: Page) => expect(page.getByRole('timer', { name: 'The sale ends in' })).toContainText('01Days03Hours59Minutes')],
  vietnamese: [async (page: Page) => expect(page.getByRole('timer')).toContainText('01Ngày03Giờ59Phút')],
  past: [async (page: Page) => expect(page.getByRole('timer')).toContainText('The sale has ended.')],
}
