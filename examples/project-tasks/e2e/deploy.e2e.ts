// The build as a host serves it: under a sub path, with a content policy that allows nothing from elsewhere and no request at all.
import { expect } from '@playwright/test'
import { choose, heading, loaded, test, toast } from './helpers'

test('works under a sub path and a strict content policy', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (!new URL(request.url()).pathname.startsWith('/showcase/tasks/')) outside.push(request.url())
  })
  const answer = await page.goto('.')
  expect(answer!.headers()['content-security-policy']).toContain("default-src 'self'; connect-src 'none'")
  // A link that the library draws, one of the router, Back, and a deep link.
  await page.getByRole('link', { name: /^Late/ }).click()
  await expect(page).toHaveURL(/\/showcase\/tasks\/tasks\?due=late$/)
  await loaded(page)
  await page.getByRole('link', { name: 'Redirect the old addresses to the new pages' }).click()
  await expect(page).toHaveURL(/\/showcase\/tasks\/tasks\/t4$/)
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Website renewal' }).click()
  await expect(heading(page, 'Website renewal')).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Website renewal')).toBeVisible()
  await loaded(page)
  await choose(page, /^Status of WEB-4/, 'Done')
  await expect(toast(page, 'WEB-4 moved to “Done”')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/tasks\/t4$/)
  expect(outside).toEqual([])
})

test('opens at the address without its last slash', async ({ page, baseURL }) => {
  // A host that answers this address with the application, and not with a redirect.
  await page.route('**/showcase/tasks', async (route) => route.fulfill({ response: await route.fetch({ url: baseURL }) }))
  await page.goto(baseURL!.slice(0, -1))
  await expect(page).toHaveURL(/\/showcase\/tasks$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
