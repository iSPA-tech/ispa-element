import { expect, type Page } from '@playwright/test'

const dialog = (page: Page, name: string) => page.getByRole('dialog', { name })

export const gateActions: Array<(page: Page) => Promise<void>> = [
  // Opens with the close button before the title; Escape closes and the focus returns to the opener.
  async (page) => {
    const opener = page.getByRole('button', { name: 'Edit post' })
    await opener.click()
    const drawer = dialog(page, 'Edit post')
    await expect(drawer).toBeVisible()
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(page.getByTestId('log')).toHaveText('Last event: Edit settled')
  },
  // The dark area closes it; a click inside does not.
  async (page) => {
    await page.getByRole('button', { name: 'Edit post' }).click()
    const drawer = dialog(page, 'Edit post')
    await drawer.getByRole('textbox', { name: 'Title' }).click()
    await expect(drawer).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(drawer).toBeHidden()
  },
  // The footer buttons are the page's own.
  async (page) => {
    await page.getByRole('button', { name: 'Edit post' }).click()
    await dialog(page, 'Edit post').getByRole('button', { name: 'Save' }).click()
    await expect(dialog(page, 'Edit post')).toBeHidden()
  },
  // The left drawer ignores the dark area; the bottom one ignores Escape.
  async (page) => {
    await page.getByRole('button', { name: 'Navigation' }).click()
    const left = dialog(page, 'Navigation')
    await page.mouse.click(1000, 300)
    await expect(left).toBeVisible()
    await left.getByRole('button', { name: 'Close' }).click()
    await expect(left).toBeHidden()
    await page.getByRole('button', { name: 'Activity' }).click()
    const bottom = dialog(page, 'Activity')
    await page.keyboard.press('Escape')
    await expect(bottom).toBeVisible()
    await bottom.getByRole('button', { name: 'Close' }).click()
    await expect(bottom).toBeHidden()
  },
  // It slides in from the edge it is on, in both presets (with reduced motion it is there at once): held at its first moment, the panel is outside the screen. The
  // focus goes to a control in the panel, and that must not scroll the dark area sideways.
  async (page) => {
    if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    for (const [opener, side] of [['Edit post', 'right'], ['Navigation', 'left'], ['Activity', 'bottom']] as const) {
      await page.getByRole('button', { name: opener }).click()
      const drawer = dialog(page, opener)
      await expect(drawer).toBeVisible()
      const slide = await drawer.evaluate((el) => {
        const slides = el.getAnimations({ subtree: true }).filter((a) => /drawer-in$/.test((a as CSSAnimation).animationName))
        const panel = (slides[0]?.effect as KeyframeEffect | undefined)?.target
        const at = (time: number) => {
          slides[0]!.currentTime = time
          const box = panel!.getBoundingClientRect()
          return { left: box.left - innerWidth, right: box.right, top: box.top - innerHeight, opacity: getComputedStyle(panel!).opacity }
        }
        if (!panel) return null
        slides[0]!.pause()
        const start = at(0)
        slides[0]!.finish()
        return { start, scroll: [el.scrollLeft, el.scrollTop], count: slides.length }
      })
      expect(slide, opener).not.toBeNull()
      expect(Math.abs({ right: slide!.start.left, left: slide!.start.right, bottom: slide!.start.top }[side]), opener).toBeLessThan(1)
      expect(slide!.start.opacity).toBe('1')
      expect(slide!.scroll).toEqual([0, 0])
      await drawer.getByRole('button', { name: 'Close' }).click()
      await expect(drawer).toBeHidden()
    }
  },
]
