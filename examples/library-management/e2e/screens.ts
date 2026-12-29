import { expect, type Page } from '@playwright/test'
import { loaded } from './helpers'

/** Every screen and state that is checked and photographed. */
export const SCREENS: Array<{ name: string; path: string; ready: (page: Page) => Promise<unknown> }> = [
  { name: 'today', path: '/', ready: (p) => expect(p.getByText('Recent activity')).toBeVisible() },
  { name: 'lend-empty', path: '/lend', ready: (p) => expect(p.getByTestId('summary')).toBeVisible() },
  { name: 'lend-ready', path: '/lend?reader=r1&book=b5', ready: (p) => expect(p.getByTestId('summary')).toContainText('Ada Brennholt takes') },
  { name: 'lend-blocked', path: '/lend?reader=r8&book=b19', ready: (p) => expect(p.getByText('is blocked and cannot borrow').first()).toBeVisible() },
  { name: 'lend-no-copy', path: '/lend?reader=r1&book=b11', ready: (p) => expect(p.getByText('No copy is on the shelf').first()).toBeVisible() },
  { name: 'loans', path: '/loans', ready: loaded },
  { name: 'loans-returned', path: '/loans?view=returned', ready: loaded },
  { name: 'books', path: '/books', ready: loaded },
  { name: 'books-no-match', path: '/books?q=zzzz', ready: (p) => expect(p.getByText('No matching books')).toBeVisible() },
  { name: 'books-error', path: '/books?simulate=fail-read', ready: (p) => expect(p.getByText('The books did not load.')).toBeVisible() },
  { name: 'readers', path: '/readers', ready: loaded },
  { name: 'reader', path: '/readers/r6', ready: (p) => expect(p.getByRole('heading', { level: 1, name: 'Kofi Amberlane' })).toBeVisible() },
  { name: 'reader-late', path: '/readers/r1', ready: (p) => expect(p.getByRole('heading', { level: 1, name: 'Ada Brennholt' })).toBeVisible() },
  { name: 'not-found', path: '/nowhere', ready: (p) => expect(p.getByText('Page not found')).toBeVisible() },
]

/** States that need a click first. */
export const OVERLAYS: typeof SCREENS = [
  {
    name: 'book-dialog-errors',
    path: '/books',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('button', { name: 'Add book' }).click()
      await p.getByRole('textbox', { name: 'ISBN' }).fill('123')
      await p.getByRole('button', { name: 'Save book' }).click()
      await expect(p.getByText('Enter the title').first()).toBeVisible()
    },
  },
  {
    name: 'return-question',
    path: '/loans',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('button', { name: /^Return An Atlas/ }).click()
      await expect(p.getByRole('button', { name: 'Return book' })).toBeVisible()
    },
  },
  {
    name: 'reader-search',
    path: '/lend',
    ready: async (p) => {
      await p.getByRole('combobox', { name: 'Reader' }).click()
      await expect(p.getByRole('option').first()).toBeVisible()
    },
  },
  {
    name: 'menu',
    path: '/',
    ready: async (p) => {
      await expect(p.getByText('Recent activity')).toBeVisible()
      const menu = p.getByRole('button', { name: 'Open menu' })
      if (await menu.isVisible()) await menu.click()
    },
  },
]
