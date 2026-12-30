import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// What the gate of the examples leaves out: axe does not run `label-content-name-mismatch` by default, and `region` is only moderate for it.

/** The elements inside `part` that a rule of axe names. */
async function named(page: Page, rule: string, part: string) {
  const { violations } = await new AxeBuilder({ page }).options({ runOnly: { type: 'rule', values: [rule] }, rules: { [rule]: { enabled: true } } }).analyze()
  const found = violations.flatMap((one) => one.nodes.map((node) => node.target.join(' ')))
  return page.evaluate(([found, part]) => found.filter((target) => document.querySelector(target)?.closest(part) || document.querySelector(target)?.querySelector(part)), [found, part] as const)
}

for (const [adapter, url] of [['vue', '/?example=select/people'], ['blade', '/blade/select/people.html']] as const)
  test(`${adapter}: an option with a description is named by what it shows, and the keyboard chooses it`, async ({ page }) => {
    await page.goto(url)
    const owner = page.getByTestId('owner')
    await owner.fill('binh.tr')
    const option = page.getByRole('option')
    await expect(option).toHaveCount(1)
    await expect(option).toHaveAccessibleName('Binh Tran binh.tran')
    expect(await named(page, 'label-content-name-mismatch', '[role="listbox"]')).toEqual([])
    // The focus stays in the field, which names the list it controls and the option that is active: how a screen reader finds the list.
    await expect(owner).toBeFocused()
    await expect(owner).toHaveAttribute('aria-controls', (await page.getByRole('listbox').getAttribute('id'))!)
    await expect(owner).toHaveAttribute('aria-activedescendant', (await option.getAttribute('id'))!)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('owner-value')).toHaveText('Owner: binh')
  })

for (const [adapter, url] of [['vue', '/?example=toast/basic'], ['react', '/react.html?example=toast/basic'], ['blade', '/blade/toast/basic.html']] as const)
  test(`${adapter}: the messages are in a named region while there are any, and are announced outside it`, async ({ page }) => {
    await page.goto(url)
    const region = page.getByRole('region', { name: 'Messages' })
    await expect(page.getByRole('button', { name: 'Error (stays)' })).toBeVisible()
    await expect(region).toHaveCount(0)
    await page.getByRole('button', { name: 'Error (stays)' }).click()
    await expect(region).toHaveCount(1)
    await expect(region.getByRole('button', { name: 'Dismiss' })).toBeVisible()
    expect(await named(page, 'region', '.i-toast')).toEqual([])
    await expect(page.locator('.i-toast [data-part="announcer"][aria-live="assertive"]')).toContainText('Could not save')
    await expect(region.locator('[aria-live]')).toHaveCount(0)
    await region.getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Escape')
    await expect(region).toHaveCount(0)
  })
