import { createRequire } from 'node:module'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

const first = (page: Page) => page.locator('.i-color-input').first()
const hex = (page: Page) => first(page).locator('[data-part="field"] input')
const preset = (page: Page, color: string) => first(page).getByRole('radio', { name: color })
const contrast = (page: Page) => first(page).locator('[data-part="contrast"]')
// Blade writes whitespace between the icons: the words are read from their own span.
const contrastText = (page: Page) => first(page).locator('[data-part="contrast-text"]')
const value = (page: Page) => page.getByTestId('value')

// The example folder cannot see the gate's own packages, so axe is loaded from the gate package.
async function axeViolations(page: Page) {
  const require = createRequire(path.resolve(import.meta.dirname, '../../../../../packages/gate/package.json'))
  const AxeBuilder = require('@axe-core/playwright').default as new (options: { page: Page }) => { analyze: () => Promise<{ violations: Array<{ id: string; impact?: string | null }> }> }
  // The rings and the focus outline fade in; colour contrast is only meaningful once they have settled.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)
}

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // The first render: the colour, the checked preset, the contrast with a pass marker made of words.
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(hex(page)).toHaveValue('#81300e')
    await expect(preset(page, '#81300e')).toHaveAttribute('aria-checked', 'true')
    await expect(contrastText(page)).toHaveText('Contrast 8.88:1 · Passes AA')
    await expect(contrast(page)).toHaveAttribute('data-pass', 'true')
    // A preset click takes the colour and moves the contrast line.
    await preset(page, '#b45309').click()
    await expect(hex(page)).toHaveValue('#b45309')
    await expect(preset(page, '#b45309')).toHaveAttribute('aria-checked', 'true')
    await expect(preset(page, '#81300e')).toHaveAttribute('aria-checked', 'false')
    await expect(value(page)).toHaveText('Current color: #b45309')
    await expect(contrastText(page)).toHaveText(/^Contrast \d+(\.\d+)?:1 · (Passes|Fails) AA$/)
  },
  async (page) => {
    // Typed colours: a short one is made long on Enter; a wrong one keeps the last colour and says so; typing again clears it.
    await hex(page).fill(' #ABC ')
    await hex(page).press('Enter')
    await expect(hex(page)).toHaveValue('#aabbcc')
    await expect(value(page)).toHaveText('Current color: #aabbcc')
    await expect(contrastText(page)).toHaveText('Contrast 1.96:1 · Fails AA')
    await expect(contrast(page)).toHaveAttribute('data-pass', 'false')
    await hex(page).fill('#12')
    await hex(page).blur()
    await expect(hex(page)).toHaveAttribute('aria-invalid', 'true')
    await expect(first(page).locator('[data-part="error"]')).toHaveText('Enter a color like #1a2b3c')
    await expect(value(page)).toHaveText('Current color: #aabbcc')
    expect(await axeViolations(page)).toEqual([])
    await hex(page).fill('#123456')
    await expect(hex(page)).not.toHaveAttribute('aria-invalid', 'true')
    await expect(first(page).locator('[data-part="error"]')).toBeHidden()
  },
  async (page) => {
    // Keyboard: Tab reaches the presets as one stop; the arrows choose the next preset and wrap.
    await preset(page, '#81300e').focus()
    await page.keyboard.press('ArrowRight')
    await expect(preset(page, '#1d4ed8')).toBeFocused()
    await expect(preset(page, '#1d4ed8')).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('End')
    await expect(preset(page, '#0f172a')).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(preset(page, '#81300e')).toBeFocused()
    await expect(value(page)).toHaveText('Current color: #81300e')
    // The locked field cannot be changed.
    const locked = page.locator('.i-color-input').last()
    await expect(locked.locator('[data-part="field"] input')).toBeDisabled()
    await expect(locked.getByRole('radio', { name: '#1d4ed8' })).toBeDisabled()
  },
  async (page) => {
    // 320px: no sideways scroll, and axe is clean in the dark theme too.
    await page.setViewportSize({ width: 320, height: 700 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const url = new URL(page.url())
    url.searchParams.set('theme', 'dark')
    await page.goto(url.toString())
    await expect(contrast(page)).toBeVisible()
    expect(await axeViolations(page)).toEqual([])
  },
]
