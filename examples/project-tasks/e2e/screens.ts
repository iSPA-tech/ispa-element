import { expect, type Page } from '@playwright/test'
import { heading, loaded } from './helpers'

/** Every screen and state that is checked and photographed. */
export const SCREENS: Array<{ name: string; path: string; ready: (page: Page) => Promise<unknown> }> = [
  { name: 'overview', path: '/', ready: (p) => expect(p.getByText('Recent activity').first()).toBeVisible() },
  { name: 'tasks', path: '/tasks', ready: loaded },
  { name: 'my-tasks', path: '/tasks?assignee=m1', ready: loaded },
  { name: 'board', path: '/tasks?view=board', ready: loaded },
  { name: 'board-progress', path: '/tasks?view=board&column=progress&assignee=m2', ready: loaded },
  { name: 'tasks-no-match', path: '/tasks?q=zzzz', ready: (p) => expect(p.getByText('No matching tasks')).toBeVisible() },
  { name: 'tasks-error', path: '/tasks?simulate=fail-read', ready: (p) => expect(p.getByText('The tasks did not load.')).toBeVisible() },
  { name: 'task', path: '/tasks/t4', ready: (p) => expect(heading(p, 'Redirect the old addresses to the new pages')).toBeVisible() },
  { name: 'task-long', path: '/tasks/t29', ready: (p) => expect(p.getByText('VN-3').first()).toBeVisible() },
  { name: 'task-not-found', path: '/tasks/nothing', ready: (p) => expect(heading(p, 'Task not found')).toBeVisible() },
  { name: 'projects', path: '/projects', ready: loaded },
  { name: 'project', path: '/projects/p1', ready: loaded },
  { name: 'project-board', path: '/projects/p2?view=board', ready: loaded },
  { name: 'project-completed', path: '/projects/p7?status=all', ready: loaded },
  { name: 'not-found', path: '/nowhere', ready: (p) => expect(heading(p, 'Page not found')).toBeVisible() },
]

/** States that need a click first. */
export const OVERLAYS: typeof SCREENS = [
  {
    name: 'task-dialog',
    path: '/tasks/t4',
    ready: async (p) => {
      await p.getByRole('button', { name: 'Edit', exact: true }).click()
      await expect(p.getByRole('textbox', { name: 'Title' })).toBeFocused()
    },
  },
  {
    name: 'task-dialog-errors',
    path: '/tasks',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('button', { name: 'Add task' }).click()
      await p.getByRole('button', { name: 'Save task' }).click()
      await expect(p.getByText('Choose a project').last()).toBeVisible()
    },
  },
  {
    name: 'project-dialog',
    path: '/projects',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('button', { name: 'Add project' }).click()
      await p.getByRole('textbox', { name: 'Name' }).fill('Guía de estilo')
      await expect(p.getByRole('textbox', { name: 'Key' })).toHaveValue('GDE')
    },
  },
  {
    name: 'date-open',
    path: '/tasks/t4',
    ready: async (p) => {
      await p.getByRole('button', { name: 'Edit', exact: true }).click()
      await p.getByRole('combobox', { name: 'Due' }).click()
      await expect(p.getByRole('dialog', { name: 'Calendar' })).toBeVisible()
    },
  },
  {
    name: 'unsaved-question',
    path: '/tasks/t4',
    ready: async (p) => {
      await p.getByRole('button', { name: 'Edit', exact: true }).click()
      await p.getByRole('textbox', { name: 'Title' }).fill('Something else')
      await p.keyboard.press('Escape')
      await expect(p.getByRole('button', { name: 'Keep editing' })).toBeVisible()
    },
  },
  {
    name: 'delete-project-question',
    path: '/projects/p1',
    ready: async (p) => {
      await p.getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(p.getByRole('alertdialog')).toBeVisible()
    },
  },
  {
    name: 'status-open',
    path: '/tasks?view=board',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('combobox', { name: /^Status of/ }).first().click()
      await expect(p.getByRole('option', { name: 'In review' })).toBeVisible()
    },
  },
  {
    name: 'moved-toast',
    path: '/tasks',
    ready: async (p) => {
      await loaded(p)
      await p.getByRole('combobox', { name: /^Status of WEB-4/ }).click()
      await p.getByRole('option', { name: 'Done' }).click()
      await expect(p.getByRole('button', { name: 'Undo' })).toBeVisible()
    },
  },
  {
    name: 'start-empty',
    path: '/tasks',
    ready: async (p) => {
      await loaded(p)
      await p.evaluate(() => (window as unknown as { tasksApi: { empty: () => void } }).tasksApi.empty())
      await p.reload()
      await expect(p.getByText('No tasks yet')).toBeVisible()
    },
  },
  {
    name: 'menu',
    path: '/',
    ready: async (p) => {
      await expect(p.getByText('Recent activity').first()).toBeVisible()
      const menu = p.getByRole('button', { name: 'Open menu' })
      if (await menu.isVisible()) await menu.click()
    },
  },
]
