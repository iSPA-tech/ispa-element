// The actions of the Vue example, with the class names of the compiled CSS.
import { expect, type Page } from '@playwright/test'

export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    // Six people and max 4: four avatars and a "+2" chip that names the two left out.
    const group = page.getByRole('group', { name: 'Assignees' })
    await expect(group.getByRole('img')).toHaveCount(5)
    const chip = group.getByRole('img', { name: '2 more: Chi Pham, Dung Hoang' })
    await expect(chip).toHaveText('+2')
    // The pointer reads the same names from the title.
    await expect(group.locator('[title]')).toHaveAttribute('title', 'Chi Pham, Dung Hoang')
    // Everyone fits in the second group, so it has no chip.
    await expect(page.getByRole('group', { name: 'Reviewers' }).getByRole('img')).toHaveCount(3)
    // The avatars overlap: the second starts before the first one ends.
    const [first, second] = await group.locator('.ispa-avatar').evaluateAll((nodes) => nodes.slice(0, 2).map((n) => n.getBoundingClientRect()))
    expect(second!.left).toBeLessThan(first!.right)
    // In every size the letters end before the 2px ring of the next avatar, so both can be read.
    const covered = await page.getByRole('group').locator('.ispa-avatar').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const next = node.nextElementSibling
        if (!next) return []
        const letters = document.createRange()
        letters.selectNodeContents(node.querySelector('[data-part="fallback"]')!)
        const over = letters.getBoundingClientRect().right - (next.getBoundingClientRect().left - 2)
        return over > 0.5 ? [`${node.textContent!.trim()} by ${over.toFixed(1)}px`] : []
      }),
    )
    expect(covered).toEqual([])
  },
]
