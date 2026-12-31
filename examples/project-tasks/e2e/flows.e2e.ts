// What a person does with the application, on a phone and on a wide screen.
import { expect, type Page } from '@playwright/test'
import { calls, choose, count, heading, loaded, stored, test, toast } from './helpers'

const taskOf = async (page: Page, id: string) => (await stored(page)).tasks.find((t: { id: string }) => t.id === id)
const edit = (page: Page, ref: string) => page.getByRole('button', { name: new RegExp(`^Edit ${ref} `) })
const statusOf = (page: Page, ref: string) => page.getByRole('combobox', { name: new RegExp(`^Status of ${ref} `) })
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name })
const title = (page: Page) => page.getByRole('textbox', { name: 'Title' })

for (const width of [390, 1440]) {
  const phone = width === 390
  test.describe(`${width}`, () => {
    test.use({ viewport: { width, height: phone ? 844 : 900 } })
    /** On a phone the filters are folded. */
    const unfold = async (page: Page) => {
      if (phone) await page.getByRole('button', { name: /^Filters/ }).click()
    }

    test('the overview leads to the lists behind its figures', async ({ page }) => {
      await page.goto('/')
      await page.getByRole('link', { name: /^Without a person/ }).click()
      await expect(page).toHaveURL('/tasks?assignee=none')
      await expect(count(page)).toHaveText('6 tasks')
      await expect(page.locator('#main')).toBeFocused()
      await page.goBack()
      await page.getByRole('link', { name: 'Field app 3.0' }).last().click()
      await expect(heading(page, 'Field app 3.0')).toBeVisible()
    })

    test('adds a task with a person, a priority and a typed date', async ({ page }) => {
      await page.goto('/tasks')
      await loaded(page)
      await page.getByRole('button', { name: 'Add task' }).click()
      const form = dialog(page, 'Add task')
      await expect(title(page)).toBeFocused()
      await form.getByRole('button', { name: 'Save task' }).click()
      await expect(form.getByText('Enter the title')).toBeVisible()
      await expect(title(page)).toBeFocused()
      expect(await calls(page, 'saveTask')).toBe(0)

      await title(page).fill('Đặt biển chỉ đường')
      await expect(form.getByText('Enter the title')).toHaveCount(0)
      await form.getByRole('combobox', { name: 'Project' }).click()
      await page.getByRole('option', { name: 'Move to the new office' }).click()
      await form.getByRole('combobox', { name: 'Assignee' }).click()
      await page.getByRole('option', { name: 'Phạm Gia Huy' }).click()
      await form.getByRole('combobox', { name: 'Priority' }).click()
      await page.getByRole('option', { name: 'Urgent' }).click()
      await form.getByRole('combobox', { name: 'Due' }).fill('31/12/2026')
      await page.keyboard.press('Tab')
      await expect(form.getByRole('combobox', { name: 'Due' })).toHaveValue('31 Dec 2026')
      // Two presses save one task.
      await form.getByRole('button', { name: 'Save task' }).dblclick()
      await expect(toast(page, 'Added OPS-8')).toBeVisible()
      await expect(form).toHaveCount(0)
      expect(await calls(page, 'saveTask')).toBe(1)
      const task = (await stored(page)).tasks.at(-1)
      expect(task).toMatchObject({ title: 'Đặt biển chỉ đường', projectId: 'p3', assigneeId: 'm6', priority: 'urgent', due: '2026-12-31', status: 'todo', number: 8 })
      // It is found without its accents, and it is still there after a reload.
      await page.getByRole('textbox', { name: 'Search tasks' }).fill('dat bien')
      await expect(count(page)).toHaveText('1 task')
      await page.reload()
      await expect(count(page)).toHaveText('1 task')
      await expect(page.getByRole('link', { name: 'Đặt biển chỉ đường' })).toBeVisible()
    })

    test('edits a task and gives the focus back to its button', async ({ page }) => {
      await page.goto('/tasks')
      await loaded(page)
      await edit(page, 'APP-3').click()
      await title(page).fill('Two people edit one visit')
      await dialog(page, 'Edit task').getByRole('combobox', { name: 'Assignee' }).click()
      await page.getByRole('option', { name: 'Teo Brandvik' }).click()
      await page.getByRole('button', { name: 'Save task' }).click()
      await expect(toast(page, 'APP-3 saved')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Two people edit one visit' })).toBeVisible()
      await expect(edit(page, 'APP-3')).toBeFocused()
      expect(await taskOf(page, 't13')).toMatchObject({ assigneeId: 'm2', revision: 2 })
    })

    test('changes a status with the keyboard alone and takes it back', async ({ page }) => {
      await page.goto('/tasks?view=board&column=progress')
      await loaded(page)
      const status = statusOf(page, 'WEB-4')
      await status.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('option', { name: 'In review' })).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(toast(page, 'WEB-4 moved to “In review”')).toBeVisible()
      expect((await taskOf(page, 't4')).status).toBe('review')
      if (phone) {
        // The card has left the column on screen: the one that took its place has the focus.
        await expect(status).toHaveCount(0)
        await expect(page.getByRole('combobox', { name: /^Status of/ }).first()).toBeFocused()
      } else {
        await expect(page.getByRole('region', { name: 'In review, 5 tasks' }).getByRole('combobox', { name: /^Status of WEB-4/ })).toBeFocused()
      }
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect(toast(page, 'WEB-4 is back in “In progress”')).toBeVisible()
      await expect(status).toBeVisible()
      expect((await taskOf(page, 't4')).status).toBe('progress')
    })

    test('filters, sorts and turns pages in the address', async ({ page }) => {
      await page.goto('/tasks')
      await expect(count(page)).toHaveText('31 tasks')
      await page.getByRole('button', { name: '2', exact: true }).click()
      await expect(page).toHaveURL('/tasks?page=2')
      await unfold(page)
      await choose(page, 'Priority', 'High')
      // A filter starts again at the first page.
      await expect(page).toHaveURL('/tasks?priority=high')
      await loaded(page)
      await choose(page, 'Assignee', 'Mara Quillon')
      await expect(page).toHaveURL('/tasks?assignee=m1&priority=high')
      await expect(count(page)).toHaveText('3 tasks')
      if (phone) {
        await expect(page.getByRole('button', { name: 'Filters (2)' })).toBeVisible()
        await choose(page, 'Sort', 'By title')
      } else await page.getByRole('columnheader', { name: 'Task' }).click()
      await expect(page).toHaveURL('/tasks?assignee=m1&priority=high&sort=title')
      await expect(page.locator('[data-record] a').first()).toHaveText(/^Confirmar/)
      await page.reload()
      await expect(count(page)).toHaveText('3 tasks')
      await page.goBack()
      await expect(page).toHaveURL('/tasks?assignee=m1&priority=high')
      await page.getByRole('button', { name: 'Clear filters' }).click()
      await expect(page).toHaveURL('/tasks')
      await expect(count(page)).toHaveText('31 tasks')
    })

    test('goes between list and board and keeps the filters', async ({ page }) => {
      await page.goto('/tasks?assignee=m2')
      await loaded(page)
      await page.getByRole('navigation', { name: 'View' }).getByRole('link', { name: 'Board' }).click()
      await expect(page).toHaveURL('/tasks?view=board&assignee=m2')
      await loaded(page)
      const column = page.getByRole('region', { name: 'In progress, 2 tasks' })
      if (phone) {
        await expect(column).toHaveCount(0)
        await page.getByRole('radio', { name: /In progress/ }).click({ force: true })
        await expect(page).toHaveURL('/tasks?view=board&assignee=m2&column=progress')
      }
      await expect(column.getByRole('listitem')).toHaveCount(2)
      await page.goBack()
      await expect(page.getByRole('table')).toBeVisible()
    })

    test('deletes a task only after the question', async ({ page }) => {
      await page.goto('/tasks/t11')
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      const question = page.getByRole('alertdialog')
      await question.getByRole('button', { name: 'Cancel' }).click()
      await expect(question).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Delete', exact: true })).toBeFocused()
      expect(await calls(page, 'removeTask')).toBe(0)
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      await question.getByRole('button', { name: 'Delete' }).click()
      await expect(page).toHaveURL('/tasks')
      await expect(toast(page, 'APP-1 deleted')).toBeVisible()
      // It stays while the next screen is drawn.
      await page.waitForTimeout(1000)
      await expect(toast(page, 'APP-1 deleted')).toBeVisible()
      expect(await taskOf(page, 't11')).toBeUndefined()
      await page.goto('/tasks/t11')
      await expect(heading(page, 'Task not found')).toBeVisible()
    })

    test('adds a project, completes it and deletes it', async ({ page }) => {
      await page.goto('/projects')
      await loaded(page)
      await page.getByRole('button', { name: 'Add project' }).click()
      await page.getByRole('textbox', { name: 'Name' }).fill('Winter event board')
      await expect(page.getByRole('textbox', { name: 'Key' })).toHaveValue('WEB')
      await page.getByRole('button', { name: 'Save project' }).click()
      // Only the server knows the other keys. Its answer stands at the field and has the focus.
      await expect(page.getByText('“Website renewal” already uses WEB')).toBeVisible()
      await expect(page.getByRole('textbox', { name: 'Key' })).toBeFocused()
      await page.getByRole('textbox', { name: 'Key' }).fill('win')
      await page.getByRole('button', { name: 'Save project' }).click()
      await expect(toast(page, 'Added “Winter event board”')).toBeVisible()
      await page.getByRole('button', { name: 'Open', exact: true }).click()
      await expect(heading(page, 'Winter event board')).toBeVisible()
      await expect(page.getByText('No tasks yet')).toBeVisible()

      await page.getByRole('button', { name: 'Add task' }).click()
      await title(page).fill('Invite the neighbours')
      await page.getByRole('button', { name: 'Save task' }).click()
      await expect(page.getByRole('link', { name: 'Invite the neighbours' })).toBeVisible()
      await expect(page.getByText('0 of 1')).toBeVisible()
      await choose(page, /^Status of WIN-1/, 'Done')
      await expect(page.getByText('1 of 1')).toBeVisible()

      await page.getByRole('button', { name: 'Edit project' }).click()
      await dialog(page, 'Edit project').getByRole('combobox', { name: 'Status' }).click()
      await page.getByRole('option', { name: 'Completed' }).click()
      await page.getByRole('button', { name: 'Save project' }).click()
      await expect(page.getByText('This project is completed.')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Add task' })).toBeDisabled()

      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      const question = page.getByRole('alertdialog')
      await expect(question.getByRole('button', { name: 'Delete' })).toBeDisabled()
      await question.getByRole('textbox').fill('WIN')
      await question.getByRole('button', { name: 'Delete' }).click()
      await expect(page).toHaveURL('/projects')
      await expect(toast(page, '“Winter event board” deleted')).toBeVisible()
      const data = await stored(page)
      expect(data.projects).toHaveLength(7)
      expect(data.tasks).toHaveLength(43)
    })

    test('keeps the theme and the menu works', async ({ page }) => {
      await page.goto('/')
      await page.getByRole('button', { name: /theme|dark|light/i }).filter({ visible: true }).click()
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      if (phone) await page.getByRole('button', { name: 'Open menu' }).click()
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My tasks' }).click()
      await expect(page).toHaveURL('/tasks?assignee=m1')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await loaded(page)
    })
  })
}
