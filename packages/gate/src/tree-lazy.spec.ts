import { expect, test, type Page } from '@playwright/test'

// Rights in a tree whose children load when a node opens. A right is saved under Books, which nobody opened: what does the form send after Books is
// unchecked? Two trees with the same data in one form: `Rights` knows the parent of the saved key (`parentKeys`), `Unknown` does not. The test is the server.
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'blade', 'astro'] as const
type Adapter = (typeof ADAPTERS)[number]
const urlOf = (adapter: Adapter) =>
  adapter === 'blade' ? '/blade/data-integrity/rights.html' : adapter === 'astro' ? '/astro-behaviour/data-integrity-rights.html' : `/data-integrity.html?page=${adapter}-rights`

type Sent = { rights: string[]; unknown: string[] }

async function open(page: Page, adapter: Adapter) {
  const sent: Sent[] = []
  await page.route('**/data-integrity-nodes*', (route) => route.fulfill({ json: [{ key: 'write', title: 'Write', isLeaf: true }, { key: 'delete', title: 'Delete', isLeaf: true }] }))
  await page.route('**/data-integrity-sent*', (route) => {
    const body = route.request().postData() ?? ''
    const form = new URLSearchParams(body)
    const both = (name: string) => [...form.getAll(name), ...form.getAll(`${name}[]`)]
    const values: Sent = body.startsWith('{') ? JSON.parse(body) : { rights: both('rights'), unknown: both('unknown') }
    sent.push({ rights: values.rights.sort(), unknown: values.unknown.sort() })
    return route.fulfill({ json: {} })
  })
  await page.goto(urlOf(adapter))
  const tree = (name: 'Rights' | 'Unknown') => page.getByRole('tree', { name })
  await expect(tree('Unknown')).toHaveAttribute('data-unplaced', '2')
  return {
    tree,
    node: (name: 'Rights' | 'Unknown', title: string) => tree(name).getByRole('treeitem', { name: title }).first(),
    async save(): Promise<Sent> {
      const before = sent.length
      await page.getByRole('button', { name: 'Save' }).click()
      await expect.poll(() => sent.length).toBe(before + 1)
      return sent.at(-1)!
    },
  }
}

const pageErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(({ page }) => expect(pageErrors.get(page)).toEqual([]))

for (const adapter of ADAPTERS)
  test.describe(adapter, () => {
    test('saved keys that are not loaded are sent as they came, and a parent that is known to have one is half checked', async ({ page }) => {
      const { tree, node, save } = await open(page, adapter)
      await expect(node('Rights', 'Books')).toHaveAttribute('aria-checked', 'mixed')
      await expect(tree('Rights')).toHaveAttribute('data-unplaced', '1')
      await expect(node('Unknown', 'Books')).toHaveAttribute('aria-checked', 'false')
      await node('Rights', 'Pages').press('Space')
      expect(await save()).toEqual({ rights: ['old', 'pages', 'write'], unknown: ['old', 'write'] })
    })

    test('a parent that is checked and cleared without being opened takes the keys that are known to be under it, and no other', async ({ page }) => {
      const { tree, node, save } = await open(page, adapter)
      for (const name of ['Rights', 'Unknown'] as const) {
        await node(name, 'Books').press('Space')
        await expect(node(name, 'Books')).toHaveAttribute('aria-checked', 'true')
      }
      // The children of a checked parent that is not loaded are not known: its own key stands for them.
      expect(await save()).toEqual({ rights: ['books', 'old', 'write'], unknown: ['books', 'old', 'write'] })
      for (const name of ['Rights', 'Unknown'] as const) {
        await node(name, 'Books').press('Space')
        await expect(node(name, 'Books')).toHaveAttribute('aria-checked', 'false')
      }
      expect(await save()).toEqual({ rights: ['old'], unknown: ['old', 'write'] })
      // What stays is told: on the tree, and in the event where it has more than the keys.
      await expect(tree('Unknown')).toHaveAttribute('data-unplaced', '2')
      if (adapter === 'vue' || adapter === 'react') expect(await page.evaluate(() => (window as any).di.model().told)).toEqual(['write', 'old'])
      // Opened after that, the first shows what was sent, and the second the key that stayed.
      for (const name of ['Rights', 'Unknown'] as const) await node(name, 'Books').press('ArrowRight')
      await expect(node('Rights', 'Write')).toHaveAttribute('aria-checked', 'false')
      await expect(node('Unknown', 'Write')).toHaveAttribute('aria-checked', 'true')
      await expect(tree('Unknown')).toHaveAttribute('data-unplaced', '1')
      expect(await save()).toEqual({ rights: ['old'], unknown: ['old', 'write'] })
    })

    test('a node that loads takes its saved key over, once', async ({ page }) => {
      const { node, save } = await open(page, adapter)
      await node('Rights', 'Books').press('ArrowRight')
      await expect(node('Rights', 'Write')).toHaveAttribute('aria-checked', 'true')
      await expect(node('Rights', 'Books')).toHaveAttribute('aria-checked', 'mixed')
      expect((await save()).rights).toEqual(['old', 'write'])
      await node('Rights', 'Write').press('Space')
      expect((await save()).rights).toEqual(['old'])
    })

    if (['html', 'blade', 'astro'].includes(adapter))
      test('a reset of the form brings a cleared key back, before and after its node loads', async ({ page }) => {
        const { node, save } = await open(page, adapter)
        await node('Rights', 'Books').press('Space')
        await node('Rights', 'Books').press('Space')
        expect((await save()).rights).toEqual(['old'])
        await page.getByRole('button', { name: 'Reset' }).click()
        await expect(node('Rights', 'Books')).toHaveAttribute('aria-checked', 'mixed')
        expect((await save()).rights).toEqual(['old', 'write'])
        await node('Rights', 'Books').press('ArrowRight')
        await node('Rights', 'Write').press('Space')
        expect((await save()).rights).toEqual(['old'])
        await page.getByRole('button', { name: 'Reset' }).click()
        await expect(node('Rights', 'Write')).toHaveAttribute('aria-checked', 'true')
        expect((await save()).rights).toEqual(['old', 'write'])
      })
  })

test('blade: without a script the saved keys are sent, each once', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.goto(urlOf('blade'))
  await expect(page.locator('input[name="rights[]"]:enabled')).toHaveCount(2)
  await page.close()
})
