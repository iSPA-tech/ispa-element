import { expect, test } from '@playwright/test'

// A select with several values: the arrow keeps its place at the end of the field when the tags wrap, and the size sets the height of the field and of its tags.

const HEIGHT = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }
const pages = { vue: '/behaviour.html?page=vue-select-many', react: '/behaviour.html?page=react-select-many', html: '/behaviour.html?page=html-select-many', blade: '/blade/behaviour/select-many.html' }

for (const [adapter, url] of Object.entries(pages)) {
  test(`${adapter}: a field with one line of tags has the height of its size, and the tags follow it`, async ({ page }) => {
    await page.goto(url)
    await expect(page.getByTestId('one-lg').getByText('Hue', { exact: true }).first()).toBeVisible()
    const tags: number[] = []
    for (const [size, height] of Object.entries(HEIGHT)) {
      const found = await page.getByTestId(`one-${size}`).evaluate((box) => ({
        field: box.firstElementChild!.getBoundingClientRect().height,
        tag: box.querySelector('[data-part="tag"], .ispa-select__tag')!.getBoundingClientRect().height,
      }))
      expect(found.field, size).toBe(height)
      tags.push(found.tag)
      // Three tags that fit on the line: the input, in which nobody types, does not start another one.
      const all = await page.getByTestId(`all-${size}`).evaluate((box) => {
        box.style.width = '272px'
        return box.firstElementChild!.getBoundingClientRect().height
      })
      expect(all, `three tags, ${size}`).toBe(height)
    }
    expect(tags).toEqual([18, 22, 24, 28, 32])
  })

  for (const dir of ['ltr', 'rtl'])
    test(`${adapter}: the arrow stays at the end and in the middle of the field at every width, ${dir}`, async ({ page }) => {
      await page.goto(url)
      await expect(page.getByTestId('all-lg').getByText('Hue', { exact: true }).first()).toBeVisible()
      const wrong = await page.evaluate((dir) => {
        document.documentElement.dir = dir
        const wrong: string[] = []
        for (const box of document.querySelectorAll<HTMLElement>('[data-testid^="all-"]'))
          for (let width = 140; width <= 360; width += 4) {
            box.style.width = `${width}px`
            const field = box.firstElementChild!.getBoundingClientRect()
            const arrow = box.querySelector('[data-part="arrow"], .ispa-select__arrow')!.getBoundingClientRect()
            const gap = dir === 'rtl' ? arrow.left - field.left : field.right - arrow.right
            const middle = Math.abs((arrow.top + arrow.bottom - field.top - field.bottom) / 2)
            const covers = [...box.querySelectorAll('[data-part="tag"], .ispa-select__tag')].some((tag) => {
              const at = tag.getBoundingClientRect()
              return at.width > 0 && at.left < arrow.right && at.right > arrow.left
            })
            if (gap < 5 || gap > 12 || middle > 1 || covers) wrong.push(`${box.dataset.testid} ${width}px: gap ${gap}, middle ${middle}, covers ${covers}`)
          }
        return wrong
      }, dir)
      expect(wrong).toEqual([])
    })
}
