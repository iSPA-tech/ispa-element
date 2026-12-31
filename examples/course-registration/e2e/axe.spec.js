import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { breakDatabase, button, dialog, openCourse, question, test } from './desk.js'

for (const theme of ['light', 'dark']) {
  for (const width of [390, 1024, 1440]) {
    test(`no axe violation and no sideways scrolling: ${theme}, ${width} px`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
      await page.setViewportSize({ width, height: 844 })
      const scan = async (name) => {
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        // Colours change with a transition; a scan in the middle of it reports colours that nobody sees.
        await page.waitForTimeout(300)
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]), name).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBe(0)
      }
      for (const path of ['/', '/courses', '/courses?q=zzz', '/courses/create', '/students', '/students/1', '/students/1/edit', '/nowhere']) {
        await page.goto(path)
        await scan(path)
      }
      await openCourse(page, 'glazing', 'Ceramics: Glazing and Firing')
      await scan('course with seats')
      await openCourse(page, 'work', 'English for Work')
      await scan('finished course')
      await openCourse(page, 'families', 'Vietnamese for Families')
      await scan('course with a waiting list')
      await button(page, 'Enrol a student').click()
      await dialog(page).getByPlaceholder('Name, parent or telephone').fill('la')
      await expect(dialog(page).getByText('Lan Nguyễn')).toBeVisible()
      await scan('dialog with students')
      // The open list lies over the buttons of the dialog.
      await page.keyboard.press('Escape')
      await button(dialog(page), 'Enrol').click()
      await expect(dialog(page).getByText('Search for a student and choose one.')).toBeVisible()
      await scan('refused dialog')
      await page.keyboard.press('Escape')
      await button(page, 'Cancel the seat of Amelia Clarke').click()
      await scan('question')
      await button(question(page), 'Keep the seat').click()
      await page.getByRole('link', { name: 'List for the teacher' }).click()
      await scan('list for the teacher')
      await page.goto('/courses/create')
      await button(page, 'Add course').click()
      await expect(page.getByRole('listitem').filter({ hasText: 'Enter a title.' })).toBeVisible()
      await scan('refused form')
      breakDatabase()
      await page.goto('/courses')
      await scan('database gone')
    })
  }
}
