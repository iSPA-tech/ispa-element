import { expect, test, type Page } from '@playwright/test'

// What only a browser shows of the theme switch (two tabs that share what is stored) and of a form whose fields in error are out of sight.

const checked = (page: Page) => page.getByRole('radio', { checked: true })
const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme ?? null)
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('ispa.theme'))

for (const adapter of ['vue', 'react', 'alpine']) {
  test(`${adapter}: following the OS in one tab does not store anything over the choice made in another`, async ({ context }) => {
    const [first, second] = [await context.newPage(), await context.newPage()]
    for (const page of [first, second]) {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto(`/behaviour.html?page=${adapter}-theme`)
      await expect(checked(page)).toHaveAccessibleName('System')
    }
    await second.getByRole('radio', { name: 'Light' }).click()
    expect(await stored(second)).toBe('light')
    await first.emulateMedia({ colorScheme: 'dark' })
    await first.waitForTimeout(150)
    expect(await stored(second)).toBe('light')
  })

  test(`${adapter}: a theme that the OS changes does not replace the choice of another tab`, async ({ context }) => {
    const [first, second] = [await context.newPage(), await context.newPage()]
    for (const page of [first, second]) {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto(`/behaviour.html?page=${adapter}-theme`)
      await expect(checked(page)).toHaveAccessibleName('System')
    }
    // Nobody has chosen: the page follows the OS, and nothing is stored.
    await first.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => theme(first)).toBe('dark')
    expect(await stored(first)).toBeNull()

    // The person chooses in the second tab, and both show it.
    await second.getByRole('radio', { name: 'Light' }).click()
    await expect(checked(first)).toHaveAccessibleName('Light')
    expect(await theme(first)).toBe('light')
    // The OS changes again: the choice stays, in both tabs and in the storage.
    await first.emulateMedia({ colorScheme: 'light' })
    await first.emulateMedia({ colorScheme: 'dark' })
    await second.emulateMedia({ colorScheme: 'dark' })
    await first.waitForTimeout(150)
    expect([await theme(first), await theme(second), await stored(first)]).toEqual(['light', 'light', 'light'])

    // Back to the system, chosen in the first tab.
    await first.getByRole('radio', { name: 'System' }).click()
    await expect(checked(second)).toHaveAccessibleName('System')
    expect([await theme(first), await theme(second), await stored(second)]).toEqual(['dark', 'dark', 'system'])
    await second.reload()
    await expect(checked(second)).toHaveAccessibleName('System')
  })
}

test.describe('vue: a form whose fields in error are out of sight', () => {
  const field = (page: Page, name: string) => page.getByRole('textbox', { name })
  const save = (page: Page) => page.getByRole('button', { name: 'Save' }).click()

  test('a field in a closed panel is shown and focused, then one in a tab', async ({ page }) => {
    await page.goto('/behaviour.html?page=vue-hidden-fields')
    // A panel of the tabs is drawn when it was shown once.
    await page.getByRole('button', { name: 'Show notes' }).click()
    await page.getByRole('button', { name: 'Show main' }).click()
    await expect(field(page, 'Note')).toBeHidden()
    await save(page)
    await expect(field(page, 'Code')).toBeFocused()
    await expect(field(page, 'Code')).toHaveAccessibleDescription('Please enter Code')
    // Only the first one: the tab stays where the person left it.
    await expect(field(page, 'Note')).toBeHidden()
    await field(page, 'Code').fill('A1')
    await save(page)
    await expect(field(page, 'Note')).toBeFocused()
  })

  test('a field that can be seen takes the focus, and no panel opens', async ({ page }) => {
    await page.goto('/behaviour.html?page=vue-hidden-fields&title')
    await save(page)
    await expect(field(page, 'Title')).toBeFocused()
    await expect(field(page, 'Code')).toBeHidden()
  })

  test('an error of a server in a tab that is not shown', async ({ page }) => {
    await page.goto('/behaviour.html?page=vue-hidden-fields')
    await page.getByRole('button', { name: 'Show notes' }).click()
    await page.getByRole('button', { name: 'Show main' }).click()
    await page.evaluate(() => (window as unknown as { refuse: () => void }).refuse())
    await expect(field(page, 'Note')).toBeFocused()
  })
})
