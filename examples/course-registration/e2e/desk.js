import { execSync } from 'node:child_process'
import { expect, test as base } from '@playwright/test'
import { env } from './environment.js'

const run = (command) => execSync(command, { env: { ...process.env, ...env } })

/** Each test starts from the example data and ends without an error in the page. */
export const test = base.extend({
  data: [async ({}, use) => {
    run('php artisan migrate:fresh --seed --force')
    await use()
  }, { auto: true }],
  quiet: [async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => message.type() === 'warning' && errors.push(message.text()))
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})

/** Takes the tables away, as when the database file is gone. */
export const breakDatabase = () => run('php artisan db:wipe --force')

export const dialog = (page) => page.getByRole('dialog')
export const question = (page) => page.getByRole('alertdialog')
export const button = (scope, name) => scope.getByRole('button', { name, exact: true })
export const toast = (page) => page.locator('[data-part=toast]')

export async function openCourse(page, words, title) {
  await page.goto(`/courses?q=${encodeURIComponent(words)}`)
  await page.getByRole('link', { name: title, exact: true }).filter({ visible: true }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
}
