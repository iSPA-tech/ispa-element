// The Blade patterns: server-rendered HTML with the Alpine plugin. Form posts are caught and counted.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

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

test('create-edit-dialog', async ({ page }) => {
  const posts = await catchPosts(page, '**/people/1')
  const errors = await open(page, 'create-edit-dialog')
  await axe(page)
  const trigger = page.getByRole('button', { name: 'Edit Ada Sample' })
  const dialog = page.getByRole('dialog', { name: 'Edit Ada Sample' })
  const name = dialog.getByRole('textbox', { name: 'Name' })
  const ask = page.getByRole('dialog', { name: 'Discard changes?' })
  // Unchanged: Escape closes at once and the focus is back.
  await trigger.press('Enter')
  await expect(name).toBeFocused()
  await axe(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  // Changed: asks, keeps, asks, drops.
  await trigger.press('Enter')
  await name.fill('Ada Changed')
  await page.keyboard.press('Escape')
  await expect(ask).toBeVisible()
  await axe(page)
  await ask.getByRole('button', { name: 'Keep editing' }).click()
  await expect(name).toHaveValue('Ada Changed')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await ask.getByRole('button', { name: 'Discard' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  await expect(name).toHaveValue('Ada Sample')
  // One request, however often it is pressed.
  await name.fill('Ada Changed')
  await name.press('Enter')
  await name.press('Enter')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await page.waitForTimeout(900)
  expect(posts).toHaveLength(1)
  expect(posts[0]).toContain('_method=PUT')
  expect(posts[0]).toContain('_ispa_form=person-1')
  expect(posts[0]).toContain('name=Ada+Changed')
  expect(errors).toEqual([])
})

test('create-edit-dialog: a refused request comes back in its own dialog', async ({ page }) => {
  const errors = await open(page, 'create-edit-dialog-refused')
  const dialog = page.getByRole('dialog', { name: 'Edit Briar Sample' })
  await expect(dialog.getByRole('heading', { name: 'Please fix these fields' })).toBeFocused()
  const email = dialog.getByRole('textbox', { name: 'Email' })
  await expect(email).toHaveValue('taken@example.test')
  await expect(email).toHaveAccessibleDescription(/This email is already used/)
  await expect(dialog.getByText('Your plan is full.')).toBeVisible()
  await axe(page)
  // The other records show neither the text nor the message.
  expect(await page.locator('#form-person-1').evaluate((form: HTMLFormElement) => [(form.elements.namedItem('email') as HTMLInputElement).value, form.querySelectorAll('[aria-invalid="true"]').length])).toEqual(['ada@example.test', 0])
  // The typed values are not stored, so leaving asks. Discard brings a page without them, with the focus on the button.
  await page.keyboard.press('Escape')
  const ask = page.getByRole('dialog', { name: 'Discard changes?' })
  // The server has flashed the refused values once: the next answer is the plain page.
  await page.route('**/create-edit-dialog-refused.html*', async (route) => route.fulfill({ response: await route.fetch({ url: route.request().url().replace('-refused', '') }) }))
  await ask.getByRole('button', { name: 'Discard' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Edit Briar Sample' })).toBeFocused()
  await expect(page.locator('#form-person-2 [name=email]')).toHaveValue('briar@example.test')
  expect(page.url()).not.toContain('#')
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

test('responsive-admin-page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  const errors = await open(page, 'responsive-admin-page')
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await axe(page)
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await menu.press('Enter')
  await expect(drawer.getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page')
  await axe(page)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(menu).toBeFocused()
  await menu.click()
  await page.setViewportSize({ width: 1280, height: 700 })
  await expect(drawer).toBeHidden()
  const side = page.getByRole('navigation', { name: 'Main' })
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(side).toBeHidden()
  await page.reload()
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  await expect(side).toBeVisible()
  await axe(page)
  expect(errors).toEqual([])
})

for (const [name, title] of [['no-access-and-error', 'You do not have access'], ['no-access-and-error-500', 'Something went wrong']]) {
  test(name!, async ({ page }) => {
    const errors = await open(page, name!)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
    await axe(page)
    expect(errors).toEqual([])
  })
}

test('search-filters-url', async ({ page }) => {
  const errors = await open(page, 'search-filters-url')
  const name = page.getByRole('textbox', { name: 'Name' })
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveValue('invited')
  await expect(page.getByRole('search')).toBeVisible()
  await axe(page)
  // The form is a GET: the filters end up in the address.
  await name.fill('br')
  await name.press('Enter')
  await expect(page).toHaveURL(/search-filters-url\.html\?q=br&status=invited/)
  await expect(page.getByRole('link', { name: 'Clear' })).toHaveAttribute('href', '/public-blade/search-filters-url.html')
  expect(errors).toEqual([])
  await open(page, 'search-filters-url-empty')
  await expect(page.getByText('Nothing matches these filters.')).toBeVisible()
  await axe(page)
})

test('list-states', async ({ page }) => {
  for (const [name, text] of [['list-states', 'Person 1'], ['list-states-empty', 'No people yet.'], ['list-states-failed', 'The list did not load.']]) {
    const errors = await open(page, name!)
    await expect(page.getByText(text!, { exact: true })).toBeVisible()
    await axe(page)
    expect(errors).toEqual([])
  }
  await page.getByRole('link', { name: 'Retry' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(4)
})

test('unsaved-changes', async ({ page }) => {
  const posts = await catchPosts(page, '**/profile')
  const errors = await open(page, 'unsaved-changes')
  const asked: string[] = []
  page.on('dialog', (dialog) => {
    asked.push(dialog.type())
    void dialog.dismiss()
  })
  await axe(page)
  // Unchanged: leaving asks nothing.
  await page.reload()
  await page.waitForTimeout(300)
  expect(asked).toEqual([])
  await page.getByRole('textbox', { name: 'Name' }).pressSequentially(' x')
  await expect(page.getByText('Unsaved changes')).toBeVisible()
  await axe(page)
  await page.evaluate(() => void setTimeout(() => location.assign('/public-blade/list-states.html')))
  await expect.poll(() => asked).toEqual(['beforeunload'])
  await expect(page).toHaveURL(/unsaved-changes/)
  // Saving asks nothing.
  await page.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => posts.length).toBe(1)
  expect(asked).toEqual(['beforeunload'])
  expect(errors).toEqual([])
  await open(page, 'unsaved-changes-refused')
  await expect(page.getByText('Unsaved changes')).toBeVisible()
  await axe(page)
})

test('the preview runs the script that the Blade shell tells a developer to copy', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const code = read('../src/admin-shell.js').split('\n').slice(1).join('\n').replace('export default adminShell', "Alpine.data('adminShell', adminShell)")
  expect(read('../../../agent-skills/shared/patterns/responsive-admin-page/blade/admin-shell.blade.php')).toContain(code.trim())
})
