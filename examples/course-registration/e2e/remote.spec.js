import AxeBuilder from '@axe-core/playwright'
import { execFileSync } from 'node:child_process'
import { expect } from '@playwright/test'
import { env } from './environment.js'
import { button, dialog, openCourse, test, toast } from './desk.js'

// The student field with 20,000 students.
test.beforeEach(() => {
  execFileSync('php', ['-r', `
    require 'vendor/autoload.php';
    (require 'bootstrap/app.php')->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
    $rows = [];
    for ($i = 1; $i <= 20000; $i++) { $name = sprintf('Person %05d', $i); $rows[] = ['name' => $name, 'phone' => (string) $i, 'language' => 'English', 'search' => strtolower($name), 'created_at' => now(), 'updated_at' => now()]; }
    foreach (array_chunk($rows, 1000) as $chunk) { Illuminate\\Support\\Facades\\DB::table('students')->insert($chunk); }
    Illuminate\\Support\\Facades\\DB::table('students')->where('phone', '777')->update(['name' => '<b>Bold</b> & Co', 'search' => 'bold co']);
  `], { env: { ...process.env, ...env } })
})
const field = (page) => dialog(page).getByPlaceholder('Name, parent or telephone')
const options = (page) => dialog(page).getByRole('option')

test('20,000 students: small pages, more at the end, markup as text, and the id is sent', async ({ page }) => {
  const asked = []
  page.on('response', async (response) => { if (new URL(response.url()).pathname.endsWith('/students') && response.request().resourceType() === 'fetch') asked.push({ q: new URL(response.url()).search, bytes: (await response.body()).length, ms: Math.round(response.request().timing().responseEnd) }) })
  await openCourse(page, 'glazing', 'Ceramics: Glazing and Firing')
  await button(page, 'Enrol a student').click()
  expect(asked).toEqual([])
  await field(page).pressSequentially('person 0', { delay: 40 })
  await expect(options(page)).toHaveCount(20)
  expect(asked.map(({ q }) => q).filter((q) => q !== '?q=')).toEqual(['?q=person+0'])
  await expect(options(page).first()).toContainText('Person 00001')
  expect((await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations.map(({ id, nodes }) => [id, nodes[0].html])).toEqual([])
  await options(page).last().scrollIntoViewIfNeeded()
  await expect(options(page)).toHaveCount(40)
  // To the end with the keyboard: the active option stays while the next page comes.
  for (let i = 0; i < 45; i++) { await page.keyboard.press('ArrowDown'); if (i % 10 === 9) await page.waitForTimeout(150) }
  expect(await options(page).count()).toBeGreaterThanOrEqual(60)
  await expect(field(page)).toHaveAttribute('aria-activedescendant', /./)

  await field(page).fill('bold')
  await expect(options(page)).toHaveCount(1)
  await expect(options(page)).toContainText('<b>Bold</b> & Co')
  await page.keyboard.press('Enter')
  await expect(dialog(page).locator('[data-part=value]')).toHaveText('<b>Bold</b> & Co')
  await button(dialog(page), 'Enrol').click()
  await expect(toast(page)).toContainText('<b>Bold</b> & Co has a seat')
  console.log('requests', JSON.stringify(asked))
})

test('the form comes back with the student that was chosen, and the page is small', async ({ page }) => {
  await openCourse(page, 'glazing', 'Ceramics: Glazing and Firing')
  await button(page, 'Enrol a student').click()
  await field(page).fill('person 00042')
  await options(page).first().click()
  await dialog(page).locator('input[name=state]').evaluateAll((all) => all.forEach((one) => (one.value = 'nonsense')))
  await button(dialog(page), 'Enrol').click()
  await expect(dialog(page).getByText('Choose a seat or the waiting list.')).toBeVisible()
  await expect(dialog(page).locator('[data-part=value]')).toHaveText('Person 00042')
  expect((await page.content()).includes('Person 00043')).toBe(false)
  await dialog(page).getByText('A seat', { exact: true }).click()
  await button(dialog(page), 'Enrol').click()
  await expect(toast(page)).toContainText('Person 00042 has a seat')
})
