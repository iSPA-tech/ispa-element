import { mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { loadContract } from '@ispa-tech/element-contracts'
import { IAttentionStrip, IspaElement, type IspaElementOptions } from '../src/index.ts'
import { expectContract } from './contract.ts'

// Ported from base-admin/src/__tests__/components/i-attention-strip.spec.ts. Only the mount differs: the link
// stub is registered as the application's RouterLink with `router: true`, and `$t` becomes the plugin's `t`.
const RouterLinkStub = defineComponent({
  name: 'RouterLink',
  props: ['to'],
  template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
})
const mountPanel = (items: unknown[], options: IspaElementOptions = { t: (k) => k }, props: Record<string, unknown> = {}) =>
  mount(IAttentionStrip, {
    props: { items: items as never, ...props },
    global: { plugins: [[IspaElement, { router: true, ...options }]] as never, components: { RouterLink: RouterLinkStub } },
  })
const item = (key: string, count: number | boolean, extra = {}) => ({ key, route: 'x', count, label: key, ...extra })
const rowLabels = (w: VueWrapper) => w.findAll('[role="listitem"]').map((row) => row.find('.font-medium.text-ink').text())

describe('i-attention-strip (Cần xử lý panel)', () => {
  it('renders nothing when nothing needs attention', () => {
    expect(mountPanel([]).find('[data-testid="attention-panel"]').exists()).toBe(false)
    expect(mountPanel([item('a', 0), item('b', false)]).find('[data-testid="attention-panel"]').exists()).toBe(false)
  })

  it('shows the panel title with the number of rows', () => {
    const w = mountPanel([item('a', 2), item('b', 0), item('c', true)])
    expect(w.find('header').text()).toContain('text.dashboard.attention.title')
    expect(w.find('header').text()).toContain('2')
  })

  it('puts danger rows first, then by count descending, stable, capped at 6', () => {
    const w = mountPanel([
      item('a', 1), item('b', 2), item('c', 5), item('d', 2), item('e', 0), item('f', 1),
      item('g', 9), item('h', 3), item('z', true, { tone: 'danger' }),
    ])
    expect(rowLabels(w)).toEqual(['z', 'g', 'c', 'h', 'b', 'd'])
  })

  it('shows "!" for yes/no conditions and the number for counts', () => {
    const w = mountPanel([item('flag', true), item('count', 4)])
    expect(w.findAll('[data-testid="attention-count"]').map((c) => c.text())).toEqual(['4', '!'])
  })

  it('shows the description and a link to where the row is handled', () => {
    const w = mountPanel([
      item('topup', true, { description: 'Hộp thư Linh hoạt cần số dư', action: 'Nạp tiền', primary: true, query: { tab: 'balance' } }),
    ])
    expect(w.text()).toContain('Hộp thư Linh hoạt cần số dư')
    const action = w.get('[data-testid="attention-action"]')
    expect(action.text()).toBe('Nạp tiền')
    expect(action.classes()).toContain('bg-primary')
    expect(JSON.parse(action.attributes('data-to')!)).toEqual({ name: 'x', query: { tab: 'balance' } })
  })

  it('falls back to the shared "Xử lý" action label', () => {
    expect(mountPanel([item('a', 1)]).get('[data-testid="attention-action"]').text()).toBe('text.dashboard.attention.open')
  })

  it('accepts a route object and merges its query', () => {
    const w = mountPanel([{ key: 'a', count: 1, route: { name: 'r', query: { a: 1 } }, query: { b: 2 } }])
    expect(JSON.parse(w.get('[data-testid="attention-action"]').attributes('data-to')!)).toEqual({ name: 'r', query: { a: 1, b: 2 } })
  })

  // New cases.
  it('uses t with fallback', () => {
    // Default `t` returns the fallback: the English strings recorded in the contract.
    const strings = loadContract('attention-strip').strings
    const w = mountPanel([{ key: 'posts_pending', route: 'x', count: 3 }], {})
    expect(w.find('header').text()).toContain(strings['text.dashboard.attention.title'])
    expect(w.find('header').text()).toContain('Needs attention')
    expect(w.get('[data-testid="attention-action"]').text()).toBe(strings['text.dashboard.attention.open'])
    expect(w.get('[data-testid="attention-action"]').text()).toBe('Handle')
    // A row label with no translation falls back to the key in words.
    expect(rowLabels(w)).toEqual(['Posts pending'])

    // An application `t` receives the key and the same fallback.
    const calls: Array<[string, string]> = []
    const translated = mountPanel([{ key: 'posts_pending', route: 'x', count: 3 }], {
      t: (key, fallback) => {
        calls.push([key, fallback])
        return key === 'text.dashboard.attention.posts_pending' ? 'Bài viết chờ duyệt' : fallback
      },
    })
    expect(rowLabels(translated)).toEqual(['Bài viết chờ duyệt'])
    expect(calls).toEqual(
      expect.arrayContaining([
        ['text.dashboard.attention.title', 'Needs attention'],
        ['text.dashboard.attention.open', 'Handle'],
        ['text.dashboard.attention.posts_pending', 'Posts pending'],
      ]),
    )
  })

  it('prop label wins over t', () => {
    const w = mountPanel([{ key: 'posts_pending', route: 'x', count: 3, label: 'Own label', action: 'Own action' }], {
      t: () => 'from t',
    })
    expect(rowLabels(w)).toEqual(['Own label'])
    expect(w.get('[data-testid="attention-action"]').text()).toBe('Own action')
    expect(w.find('header').text()).toContain('from t')
  })

  it('caps rows with `max`', () => {
    const items = [item('a', 5), item('b', 4), item('c', 3), item('d', 2)]
    const w = mountPanel(items, { t: (k) => k }, { max: 2 })
    expect(rowLabels(w)).toEqual(['a', 'b'])
    // The badge counts every row that needs attention, not only those shown.
    expect(w.find('header').text()).toContain('4')
  })

  it('marks the row tone and colours the count chip', () => {
    const w = mountPanel([item('a', 1, { tone: 'danger' }), item('b', 1), item('c', 1, { tone: 'other' })])
    const rows = w.findAll('[role="listitem"]')
    expect(rows.map((r) => r.attributes('data-tone'))).toEqual(['danger', 'warning', 'warning'])
    expect(rows[0]!.get('[data-testid="attention-count"]').classes()).toEqual(expect.arrayContaining(['bg-danger-soft', 'text-danger-ink']))
    expect(rows[1]!.get('[data-testid="attention-count"]').classes()).toEqual(expect.arrayContaining(['bg-warning-soft', 'text-warning-ink']))
  })

  it('names the section by its title and exposes a list', () => {
    const w = mountPanel([item('a', 1)])
    const section = w.get('section')
    const titleId = section.attributes('aria-labelledby')
    expect(titleId).toBeTruthy()
    expect(w.get(`[id="${titleId}"]`).text()).toBe('text.dashboard.attention.title')
    expect(w.find('[role="list"] > [role="listitem"]').exists()).toBe(true)
  })

  it('falls back to anchors without a router', () => {
    const w = mount(IAttentionStrip, {
      props: { items: [{ key: 'a', count: 1, route: '/posts?status=pending' }, { key: 'b', count: 1, route: { name: 'r' } }] },
    })
    const actions = w.findAll('[data-testid="attention-action"]')
    expect(actions.map((a) => a.element.tagName)).toEqual(['A', 'A'])
    expect(actions[0]!.attributes('href')).toBe('/posts?status=pending')
    expect(actions[1]!.attributes('href')).toBeUndefined()
  })

  it('keeps the admin class strings', () => {
    const w = mountPanel([item('a', 1), item('b', 1, { primary: true })])
    expect(w.get('section').attributes('class')).toBe('overflow-hidden rounded-xl border border-border bg-surface')
    expect(w.get('[role="listitem"]').attributes('class')).toBe(
      'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]',
    )
    const [plain, primary] = w.findAll('[data-testid="attention-action"]')
    expect(plain!.attributes('class')).toBe(
      'inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold no-underline max-sm:col-start-2 max-sm:h-10 max-sm:justify-self-start ' +
        'border border-border-strong bg-surface text-ink hover:bg-surface-hover',
    )
    expect(primary!.attributes('class')).toBe(
      'inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold no-underline max-sm:col-start-2 max-sm:h-10 max-sm:justify-self-start ' +
        'bg-primary text-on-primary hover:bg-primary-hover',
    )
  })

  it('attention strip matches its contract', () => {
    expectContract(IAttentionStrip, 'attention-strip')
  })

  it('drops an address that would run code', () => {
    const w = mountPanel([item('a', 1, { route: 'javascript:alert(1)' })], { router: false })
    expect(w.get('[data-testid="attention-action"]').attributes('href')).toBeUndefined()
  })

  it('offers the rows over `max` behind a "Show N more" button', async () => {
    const w = mountPanel([item('a', 5), item('b', 4), item('c', 3), item('d', 2), item('e', 1)], {}, { max: 2 })
    const more = w.get('[data-testid="attention-more"]')
    expect(more.text()).toBe('Show 3 more')
    await more.trigger('click')
    expect(rowLabels(w)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(w.find('[data-testid="attention-more"]').exists()).toBe(false)
  })

  it('names each link by its row, so two "Handle" links differ', () => {
    const w = mountPanel([item('a', 2), item('b', 1)], {})
    expect(w.findAll('[data-testid="attention-action"]').map((a) => a.attributes('aria-label'))).toEqual(['Handle: a', 'Handle: b'])
  })
})
