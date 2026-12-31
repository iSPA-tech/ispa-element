// What must not go wrong: order of answers, unsaved values, two tabs, failures and damaged data.
import { expect, type Page } from '@playwright/test'
import { calls, choose, count, delayNext, heading, loaded, setMode, stored, test, toast } from './helpers'

const title = (page: Page) => page.getByRole('textbox', { name: 'Title' })
const discard = (page: Page) => page.getByRole('alertdialog', { name: 'Discard your changes?' })
const taskOf = async (page: Page, id: string) => (await stored(page)).tasks.find((t: { id: string }) => t.id === id)

/** Opens the dialog of WEB-4 from the list and types a title that is not saved. */
async function typed(page: Page) {
  await page.goto('/projects')
  await loaded(page)
  await page.getByRole('link', { name: 'All tasks' }).click()
  await loaded(page)
  await page.getByRole('button', { name: /^Edit WEB-4/ }).click()
  await title(page).fill('Not saved')
}

test.describe('order', () => {
  test('a late answer never replaces a newer one', async ({ page }) => {
    await page.goto('/tasks')
    await loaded(page)
    await delayNext(page, 'tasks', 1500)
    await choose(page, 'Priority', 'Urgent')
    await choose(page, 'Priority', 'Low')
    await expect(count(page)).toHaveText('6 tasks')
    await page.waitForTimeout(1700)
    await expect(count(page)).toHaveText('6 tasks')
  })

  test('a task on its way takes no second move, and others can move', async ({ page }) => {
    await page.goto('/tasks')
    await loaded(page)
    await delayNext(page, 'moveTask', 1200)
    await choose(page, /^Status of WEB-4/, 'In review')
    await choose(page, /^Status of WEB-4/, 'To do')
    await choose(page, /^Status of APP-4/, 'In review')
    await expect(toast(page, 'APP-4 moved to “In review”')).toBeVisible()
    await expect(toast(page, 'WEB-4 moved to “In review”')).toBeVisible()
    expect(await calls(page, 'moveTask')).toBe(2)
    expect((await taskOf(page, 't4')).status).toBe('review')
    expect((await taskOf(page, 't14')).status).toBe('review')
  })

  test('a card is dragged to another column with the mouse', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/tasks?view=board')
    await loaded(page)
    // Onto the head of the column: its middle is below the window, and the page would scroll under the pressed mouse button.
    const head = { targetPosition: { x: 60, y: 18 } }
    await page.locator('[data-record="t4"]').dragTo(page.getByRole('region', { name: /^In review/ }), head)
    await expect(toast(page, 'WEB-4 moved to “In review”')).toBeVisible()
    await expect(page.getByRole('region', { name: 'In review, 5 tasks' }).locator('[data-record="t4"]')).toBeVisible()
    // In its own column it stays where it is, and nothing is asked of the server.
    await page.locator('[data-record="t12"]').dragTo(page.getByRole('region', { name: /^In progress/ }), head)
    expect(await calls(page, 'moveTask')).toBe(1)
  })
})

test.describe('unsaved values', () => {
  test('Back asks, twice pressed asks once, and "Keep editing" keeps them', async ({ page }) => {
    await typed(page)
    await page.goBack()
    await expect(discard(page)).toBeVisible()
    await page.goBack()
    await expect(discard(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Keep editing' }).click()
    await expect(page).toHaveURL('/tasks')
    await expect(title(page)).toHaveValue('Not saved')
    await page.goBack()
    await page.getByRole('button', { name: 'Discard' }).click()
    await expect(page).toHaveURL('/projects')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect((await taskOf(page, 't4')).title).toBe('Redirect the old addresses to the new pages')
  })

  test('Escape and Cancel ask, and the focus goes back to the button', async ({ page }) => {
    await typed(page)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Keep editing' }).click()
    await expect(title(page)).toHaveValue('Not saved')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Discard' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Edit WEB-4/ })).toBeFocused()
  })

  test('a reload is stopped by the browser', async ({ page }) => {
    await typed(page)
    const asked = page.waitForEvent('dialog')
    void page.reload().catch(() => {})
    const dialog = await asked
    expect(dialog.type()).toBe('beforeunload')
    await dialog.dismiss()
    await expect(title(page)).toHaveValue('Not saved')
  })

  test('without changes Back closes the dialog, and an open question too', async ({ page }) => {
    await page.goto('/tasks')
    await loaded(page)
    await choose(page, 'Priority', 'High')
    // The count of the list before the filter reads the same way: wait for the address first.
    await expect(page).toHaveURL(/priority=/)
    await loaded(page)
    await page.getByRole('button', { name: /^Edit APP-4/ }).click()
    await expect(title(page)).toBeFocused()
    await page.goBack()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page).toHaveURL('/tasks')
    await page.goto('/tasks/t4')
    await page.getByRole('link', { name: 'Website renewal' }).last().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(heading(page, 'Redirect the old addresses to the new pages')).toBeVisible()
  })

  test('a save on its way cannot be left', async ({ page }) => {
    await typed(page)
    await delayNext(page, 'saveTask', 1200)
    await page.getByRole('button', { name: 'Save task' }).click()
    await page.goBack()
    await page.keyboard.press('Escape')
    await expect(toast(page, 'WEB-4 saved')).toBeVisible()
    await expect(page).toHaveURL('/tasks')
    expect((await taskOf(page, 't4')).title).toBe('Not saved')
  })

  test('a date that cannot be read stops the save and says so', async ({ page }) => {
    await page.goto('/tasks/t4')
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const due = page.getByRole('combobox', { name: 'Due' })
    await due.fill('31/02/2027')
    await page.keyboard.press('Tab')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(due).toHaveAttribute('aria-invalid', 'true')
    await expect(due).toBeFocused()
    expect(await calls(page, 'saveTask')).toBe(0)
  })
})

test.describe('two tabs', () => {
  test('a change of another tab shows here, and an old dialog cannot overwrite it', async ({ page, context }) => {
    await page.goto('/tasks/t4')
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await title(page).fill('Mine')
    const other = await context.newPage()
    await other.clock.install({ time: new Date(2026, 11, 29, 10, 0) })
    await other.goto('/tasks/t4')
    await choose(other, /^Status of WEB-4/, 'In review')
    await expect(toast(other, 'WEB-4 moved to “In review”')).toBeVisible()

    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(page.getByText('This task was changed since you opened it.')).toBeVisible()
    await expect(title(page)).toHaveValue('Mine')
    await page.getByRole('button', { name: 'Load the new version' }).click()
    await expect(title(page)).toHaveValue('Redirect the old addresses to the new pages')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('combobox', { name: /^Status of WEB-4/ })).toHaveAccessibleDescription('In review')
  })
})

test.describe('failures', () => {
  test('loading can be tried again', async ({ page }) => {
    for (const [path, message] of [['/', 'The overview did not load.'], ['/tasks', 'The tasks did not load.'], ['/tasks/t4', 'The task did not load.'], ['/projects', 'The projects did not load.'], ['/projects/p1', 'The project did not load.']]) {
      await page.goto(`${path}?simulate=fail-read`)
      await expect(page.getByText(message!)).toBeVisible()
      await setMode(page, 'normal')
      await page.getByRole('button', { name: 'Retry' }).click()
      await expect(page.getByText(message!)).toHaveCount(0)
      await expect(page.getByText(/WEB/).first()).toBeVisible()
    }
  })

  test('a refused save keeps the dialog and what was typed', async ({ page }) => {
    await typed(page)
    await setMode(page, 'fail-write')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(page.getByText('The server could not save. Try again.')).toBeVisible()
    await expect(title(page)).toHaveValue('Not saved')
    await setMode(page, 'normal')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(toast(page, 'WEB-4 saved')).toBeVisible()
  })

  test('a refused move puts the status back, a refused delete keeps its question', async ({ page }) => {
    await page.goto('/tasks/t4')
    const status = page.getByRole('combobox', { name: /^Status of WEB-4/ })
    await expect(status).toBeVisible()
    await setMode(page, 'fail-write')
    await choose(page, /^Status of WEB-4/, 'Done')
    await expect(toast(page, 'The server could not save.')).toBeVisible()
    await expect(status).toHaveAccessibleDescription('In progress')
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    const question = page.getByRole('alertdialog')
    await question.getByRole('button', { name: 'Delete' }).click()
    // The press takes the message about the move away; the next one is about the delete.
    await expect(toast(page, 'The server could not save.')).toHaveCount(0)
    await expect(toast(page, 'The server could not save.')).toBeVisible()
    await expect(question).toBeVisible()
    expect(await taskOf(page, 't4')).toBeDefined()
    await setMode(page, 'normal')
    await question.getByRole('button', { name: 'Delete' }).click()
    await expect(page).toHaveURL('/tasks')
  })
})

test.describe('data', () => {
  test('starts empty, and a reset brings the demo back', async ({ page }) => {
    await page.goto('/tasks')
    await loaded(page)
    await page.getByRole('button', { name: 'Start empty' }).click()
    await page.getByRole('button', { name: 'Delete all' }).click()
    await expect(page.getByText('No tasks yet')).toBeVisible()
    await page.getByRole('link', { name: 'Overview' }).click()
    await expect(page.getByText('Nothing is urgent')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Nothing is urgent')).toBeVisible()
    await page.getByRole('button', { name: 'Reset demo data' }).click()
    await page.getByRole('button', { name: 'Reset data' }).click()
    await expect(page.getByRole('link', { name: 'Redirect the old addresses to the new pages' })).toBeVisible()
  })

  test('damaged data is replaced and the screen says so', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('project-tasks', '{"version":1,"tasks":"gone"}'))
    await page.goto('/')
    await expect(page.getByText('The saved data was damaged and has been replaced with the demo data.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Redirect the old addresses to the new pages' })).toBeVisible()
  })

  test('a task due today is late after midnight, without a reload', async ({ page }) => {
    await page.clock.setSystemTime(new Date(2026, 11, 29, 23, 59))
    await page.goto('/tasks/t13')
    await expect(page.getByText('Due today')).toBeVisible()
    await page.clock.fastForward('02:00')
    await expect(page.getByText('1 day late')).toBeVisible()
  })
})
