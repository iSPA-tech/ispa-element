// The Blade patterns: server-rendered HTML with the Alpine plugin. Form posts are caught and counted.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, name: string, query = '') => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // `DARK=1` runs the same tests in the dark theme.
  await page.goto(`/public-blade/${name}.html${query}${process.env.DARK ? `${query ? '&' : '?'}dark` : ''}`)
  // Alpine has started when nothing is left to initialise.
  await page.waitForTimeout(300)
  return errors
}
const axe = async (page: Page) => {
  await page.waitForTimeout(350)
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
/** Holds the answer back, so that a second press happens while the first post is on its way. */
const catchPosts = async (page: Page, url: string) => {
  const posts: string[] = []
  await page.route(url, async (route) => {
    posts.push(route.request().postData() ?? '')
    await new Promise((resolve) => setTimeout(resolve, 600))
    await route.fulfill({ status: 204 })
  })
  return posts
}

test('status-badge', async ({ page }) => {
  const errors = await open(page, 'status-badge')
  for (const word of ['Active', 'Invited', 'Blocked', 'archived', 'Unknown']) await expect(page.getByText(word, { exact: true })).toBeVisible()
  await axe(page)
  expect(errors).toEqual([])
})

test('login', async ({ page }) => {
  const posts = await catchPosts(page, '**/login')
  const errors = await open(page, 'login')
  await axe(page)
  const button = page.getByRole('button', { name: 'Sign in' })
  await button.click()
  // The browser refuses the empty form.
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused()
  expect(posts).toHaveLength(0)
  await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.test')
  const password = page.locator('input[name="password"]')
  await password.fill('secret')
  await password.press('Enter')
  await password.press('Enter')
  await page.waitForTimeout(900)
  expect(posts).toHaveLength(1)
  expect(posts[0]).toContain('password=secret')
  expect(page.url()).not.toContain('secret')
  await open(page, 'login-failed')
  await expect(page.getByText('These credentials do not match our records.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue('ada@example.test')
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
  await expect(password).toHaveValue('')
  await axe(page)
  expect(errors).toEqual([])
})

test('confirm-delete', async ({ page }) => {
  const posts = await catchPosts(page, '**/people/1')
  const errors = await open(page, 'confirm-delete')
  await axe(page)
  const trigger = page.getByRole('button', { name: 'Delete Ada Sample' })
  await trigger.press('Enter')
  const ask = page.getByRole('dialog', { name: 'Delete Ada Sample?' })
  await expect(ask.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await axe(page)
  await page.keyboard.press('Escape')
  await expect(ask).toBeHidden()
  await expect(trigger).toBeFocused()
  expect(posts).toHaveLength(0)
  await trigger.click()
  await ask.getByRole('button', { name: 'Delete' }).click()
  await page.waitForTimeout(900)
  expect(posts).toHaveLength(1)
  expect(posts[0]).toContain('_method=DELETE')
  expect(errors).toEqual([])
})

test('server-pagination', async ({ page }) => {
  const errors = await open(page, 'server-pagination', '?page=2&q=a')
  await expect(page.getByText('Person 11', { exact: true })).toBeVisible()
  await expect(page.locator('[aria-current="page"]')).toHaveText('2')
  // Links keep the other parameters.
  await expect(page.locator('a[data-page="3"]')).toHaveAttribute('href', /(?=.*page=3)(?=.*q=a)/)
  await axe(page)
  await open(page, 'server-pagination-empty')
  await expect(page.getByText('No people yet.')).toBeVisible()
  await axe(page)
  await open(page, 'server-pagination-past')
  await expect(page.getByRole('link', { name: 'Go to the first page' })).toBeVisible()
  await axe(page)
  expect(errors).toEqual([])
})

test('server-errors', async ({ page }) => {
  const posts = await catchPosts(page, '**/profile')
  const errors = await open(page, 'server-errors')
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused()
  await expect(page.getByText('Your plan is full.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada')
  const email = page.getByRole('textbox', { name: 'Email' })
  await expect(email).toHaveValue('taken@example.test')
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(/This email is already used/)
  await axe(page)
  await page.getByRole('link', { name: 'Email' }).press('Enter')
  await expect(email).toBeFocused()
  await email.fill('free@example.test')
  await email.press('Enter')
  await page.waitForTimeout(900)
  expect(posts).toHaveLength(1)
  expect(errors).toEqual([])
})
