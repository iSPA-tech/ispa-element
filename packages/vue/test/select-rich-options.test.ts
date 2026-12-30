import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { ISelect, IspaElement } from '../src/index.ts'

const PEOPLE = [
  { label: 'Nguyễn Văn An', value: 1, description: 'an.nguyen', avatar: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
  { label: 'Trần Thị Bình', value: 2, description: 'binh.tran', avatar: '' },
  { label: 'Lê Cường', value: 3, description: 'cuong.le', avatar: '' },
]

const wrappers: Array<{ unmount(): void }> = []
function mountSelect(props: Record<string, unknown> = {}) {
  const w = mount(ISelect, { props: { options: PEOPLE, showSearch: true, ...props }, attachTo: document.body, global: { plugins: [[IspaElement, {}]] } })
  wrappers.push(w)
  return w
}
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
const options = () => Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'))
const open = async (w: ReturnType<typeof mountSelect>) => {
  await w.get('[data-part="selector"]').trigger('mousedown')
  await flushPromises()
}
const type = async (w: ReturnType<typeof mountSelect>, text: string) => {
  await w.get('input').setValue(text)
  await flushPromises()
}

describe('ISelect options with an avatar and a second line', () => {
  it('draws the avatar, the label and the description muted under it', async () => {
    const w = mountSelect()
    await open(w)
    const [first, second] = options()
    expect(first!.querySelector('img[data-part="option-avatar"]')?.getAttribute('alt')).toBe('')
    expect(first!.querySelector('[data-part="option-label"]')!.textContent).toBe('Nguyễn Văn An')
    expect(first!.querySelector('[data-part="option-description"]')!.textContent).toBe('an.nguyen')
    expect(first!.querySelector('[data-part="option-description"]')!.classList.contains('text-ink-muted')).toBe(true)
    // An empty avatar string draws initials.
    expect(second!.querySelector('img')).toBeNull()
    expect(second!.querySelector('[data-part="option-avatar"]')!.textContent).toBe('TT')
    expect(second!.querySelector('[data-part="option-avatar"]')!.getAttribute('aria-hidden')).toBe('true')
    // Every row has the room for two lines.
    expect(options().every((o) => o.classList.contains('h-12'))).toBe(true)
  })

  it('reads the highlighted option as its label followed by its description', async () => {
    const w = mountSelect()
    await open(w)
    await w.get('input').trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    const activeId = w.get('input').attributes('aria-activedescendant')!
    const option = document.getElementById(activeId)!
    // Named by its two lines: a name of its own would not match the text on the screen.
    expect(option.hasAttribute('aria-label')).toBe(false)
    expect([...option.querySelectorAll('[data-part="option-label"], [data-part="option-description"]')].map((el) => el.textContent)).toEqual(['Nguyễn Văn An', 'an.nguyen'])
  })

  it('finds a person by the username in the description, and by the name', async () => {
    const w = mountSelect()
    await open(w)
    await type(w, 'binh.tr')
    expect(options().map((o) => o.querySelector('[data-part="option-label"]')!.textContent)).toEqual(['Trần Thị Bình'])
    await type(w, 'cường')
    expect(options().map((o) => o.querySelector('[data-part="option-label"]')!.textContent)).toEqual(['Lê Cường'])
  })

  it('shows only the label for the chosen value', async () => {
    const w = mountSelect({ modelValue: 1 })
    const value = w.get('[data-part="value"]')
    expect(value.text()).toBe('Nguyễn Văn An')
    expect(value.find('img').exists()).toBe(false)
    expect(value.find('[data-part="option-description"]').exists()).toBe(false)
  })

  it('shows the small avatar in a tag of multiple mode', async () => {
    const w = mountSelect({ mode: 'multiple', modelValue: [1, 2] })
    const tags = w.findAll('[data-part="tag"]')
    expect(tags).toHaveLength(2)
    expect(tags[0]!.find('img[data-part="tag-avatar"]').exists()).toBe(true)
    expect(tags[1]!.get('[data-part="tag-avatar"]').text()).toBe('TT')
    expect(tags[1]!.text()).toContain('Trần Thị Bình')
    expect(tags[1]!.text()).not.toContain('binh.tran')
  })

  it('keeps plain options as they were: one line, no avatar, h-8 rows', async () => {
    const w = mountSelect({ options: [{ label: 'Apple', value: 'a' }, { label: 'Pear', value: 'p' }] })
    await open(w)
    expect(options().every((o) => o.classList.contains('h-8') && !o.hasAttribute('aria-label'))).toBe(true)
    expect(document.body.querySelector('[data-part="option-avatar"]')).toBeNull()
  })

  it('a description alone makes a two-line row with no avatar', async () => {
    const w = mountSelect({ options: [{ label: 'Free', value: 'f', description: 'Up to 3 projects' }] })
    await open(w)
    expect(options()[0]!.querySelector('[data-part="option-avatar"]')).toBeNull()
    expect(options()[0]!.querySelector('[data-part="option-description"]')!.textContent).toBe('Up to 3 projects')
  })

  it('a long list of rich options still windows its rows at 48px', async () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ label: `Person ${i}`, value: i, description: `user${i}`, avatar: '' }))
    const w = mountSelect({ options: many })
    await open(w)
    expect(options().length).toBeLessThan(100)
    expect(document.body.querySelector<HTMLElement>('[data-part="rows"]')!.style.height).toBe(`${300 * 48}px`)
  })
})
