import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ISkeleton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountSkeleton = (props: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) =>
  mount(ISkeleton, { props, slots: { default: '<p data-testid="content">Loaded text</p>' }, ...extra })
const lines = (w: ReturnType<typeof mountSkeleton>) => w.findAll('[data-part="line"]')

describe('ISkeleton', () => {
  it('skeleton shows slot when loaded', async () => {
    const w = mountSkeleton()
    expect(w.find('[data-testid="content"]').exists()).toBe(false)
    expect(lines(w)).toHaveLength(3)
    await w.setProps({ loading: false })
    expect(w.get('[data-testid="content"]').text()).toBe('Loaded text')
    expect(w.find('.i-skeleton').exists()).toBe(false)
    expect(lines(w)).toHaveLength(0)
    await w.setProps({ loading: true })
    expect(w.find('[data-testid="content"]').exists()).toBe(false)
  })

  it('skeleton is aria-busy', () => {
    const w = mountSkeleton()
    const root = w.get('.i-skeleton')
    expect(root.attributes('aria-busy')).toBe('true')
    expect(root.attributes('role')).toBe('status')
    const label = w.get('[data-part="label"]')
    expect(label.text()).toBe('Loading')
    expect(label.classes()).toContain('sr-only')
    // The blocks are decoration.
    expect(w.get('[data-part="blocks"]').attributes('aria-hidden')).toBe('true')
  })

  it('takes the hidden label from t', () => {
    const w = mountSkeleton({}, { global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.skeleton.loading' ? 'Đang tải' : fallback) }]] } })
    expect(w.get('[data-part="label"]').text()).toBe('Đang tải')
  })

  it('renders the asked number of lines with a shorter last one, and an avatar when asked', () => {
    const five = mountSkeleton({ lines: 5 })
    expect(lines(five)).toHaveLength(5)
    expect(lines(five).at(-1)!.classes()).toContain('w-3/5')
    expect(lines(five)[0]!.classes()).toContain('w-full')
    // A single line stays full width; nonsense counts give one line.
    expect(lines(mountSkeleton({ lines: 1 }))[0]!.classes()).toContain('w-full')
    expect(lines(mountSkeleton({ lines: 0 }))).toHaveLength(1)
    expect(lines(mountSkeleton({ lines: -3 }))).toHaveLength(1)
    expect(mountSkeleton().find('[data-part="avatar"]').exists()).toBe(false)
    expect(mountSkeleton({ avatar: true }).get('[data-part="avatar"]').classes()).toEqual(expect.arrayContaining(['size-10', 'rounded-full']))
  })

  it('shimmers, and is a plain still block under reduced motion', () => {
    const block = lines(mountSkeleton())[0]!.classes()
    expect(block).toEqual(expect.arrayContaining(['animate-shimmer', 'motion-reduce:animate-none', 'motion-reduce:bg-none']))
    // The base colour is visible on the page and on a surface in both themes.
    expect(block).toContain('bg-border')
  })

  it('gives its attributes to the skeleton, not to the loaded content', async () => {
    const w = mountSkeleton({}, { attrs: { class: 'my-4', 'data-testid': 'post-skeleton' } })
    expect(w.get('.i-skeleton').classes()).toContain('my-4')
    expect(w.get('.i-skeleton').attributes('data-testid')).toBe('post-skeleton')
    await w.setProps({ loading: false })
    expect(w.find('[data-testid="post-skeleton"]').exists()).toBe(false)
  })

  it('skeleton matches its contract', () => {
    expectContract(ISkeleton, 'skeleton')
  })

  it('silent says nothing, so a parent can announce a whole list once', () => {
    const w = mount(ISkeleton, { props: { silent: true }, global: { plugins: [IspaElement] } })
    expect(w.attributes('role')).toBeUndefined()
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.text()).toBe('')
  })
})
