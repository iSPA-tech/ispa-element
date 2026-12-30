import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IAlert, IProgress, IResult, ISkeleton, IspaElement, IStatistic, ISwitch } from '../src/index.ts'
import { expectContract } from './contract.ts'

const plugin = { global: { plugins: [[IspaElement, { locale: () => 'en-US' }] as [typeof IspaElement, object]] } }

describe('IResult', () => {
  it('result matches its contract', () => expectContract(IResult, 'result'))

  it('shows the outcome with its icon colour, text, actions and detail', () => {
    const w = mount(IResult, {
      props: { status: 'success', title: 'Payment received', subTitle: 'Order 2041 is on its way.' },
      slots: { extra: '<button>Back to orders</button>', default: '<p>Receipt sent to you@example.com</p>' },
    })
    expect(w.get('[data-part="icon"]').classes()).toContain('text-success-mark')
    expect(w.get('h2').text()).toBe('Payment received')
    expect(w.get('[data-part="subtitle"]').text()).toBe('Order 2041 is on its way.')
    expect(w.get('[data-part="extra"] button').text()).toBe('Back to orders')
    expect(w.get('[data-part="content"]').text()).toContain('Receipt sent')
    const tone = (status: string) => mount(IResult, { props: { status } }).get('[data-part="icon"]').classes().find((c) => c.startsWith('text-'))
    expect([tone('error'), tone('500'), tone('warning'), tone('404'), tone('403'), tone('info'), tone('unknown')]).toEqual([
      'text-danger-mark', 'text-danger-mark', 'text-warning-mark', 'text-warning-mark', 'text-warning-mark', 'text-info-mark', 'text-info-mark',
    ])
  })

  it('draws the title as a heading of the level that the page needs, 2 by default', () => {
    const tag = (props: object, slots = {}) => mount(IResult, { props: { title: 'Paid', ...props }, slots }).get('[data-part="title"]').element.tagName
    expect(tag({})).toBe('H2')
    expect([1, 2, 3, 4, 5, 6].map((headingLevel) => tag({ headingLevel }))).toEqual(['H1', 'H2', 'H3', 'H4', 'H5', 'H6'])
    expect(tag({ headingLevel: 1 }, { title: '<b>Paid</b>' })).toBe('H1')
    // Not a heading level: the default.
    expect([0, 7, 2.5, Number.NaN].map((headingLevel) => tag({ headingLevel }))).toEqual(['H2', 'H2', 'H2', 'H2'])
    // The level does not change the look.
    const classes = (headingLevel: number) => mount(IResult, { props: { title: 'Paid', headingLevel } }).get('[data-part="title"]').classes()
    expect(classes(1)).toEqual(classes(2))
  })
})

describe('IProgress', () => {
  it('progress matches its contract', () => expectContract(IProgress, 'progress'))

  it('is a named progress bar with a clamped value', () => {
    const w = mount(IProgress, { props: { percent: 42.4 }, attrs: { 'aria-label': 'Upload' }, ...plugin })
    expect(w.attributes()).toMatchObject({ role: 'progressbar', 'aria-valuenow': '42', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'Upload' })
    // The fill is as wide as the track and slides back by the part not done: only `translate` moves, never `width`.
    const fill = w.get<HTMLElement>('[data-part="bar"]')
    expect(fill.element.style.width).toBe('')
    expect(fill.element.style.getPropertyValue('--gap')).toBe('57.6%')
    expect(fill.classes()).toEqual(expect.arrayContaining(['w-full', '-translate-x-(--gap)', 'rtl:translate-x-(--gap)', 'transition-[translate]', 'motion-reduce:transition-none']))
    expect(fill.classes()).not.toContain('transition-[width]')
    expect(w.get('[data-part="info"]').text()).toBe('42%')
    expect(mount(IProgress, { props: { percent: 180 }, ...plugin }).attributes('aria-valuenow')).toBe('100')
    expect(mount(IProgress, { props: { percent: -5 }, ...plugin }).attributes('aria-valuenow')).toBe('0')
    // Without a name from the page, the string names it.
    expect(mount(IProgress, plugin).attributes('aria-label')).toBe('Progress')
    expect(mount(IProgress, { props: { showInfo: false }, ...plugin }).find('[data-part="info"]').exists()).toBe(false)
  })

  it('slides the whole fill out at 0% and leaves it in place at 100%', () => {
    const gap = (percent: number) => mount(IProgress, { props: { percent }, ...plugin }).get<HTMLElement>('[data-part="bar"]').element.style.getPropertyValue('--gap')
    expect(gap(0)).toBe('100%')
    expect(gap(-5)).toBe('100%')
    expect(gap(100)).toBe('0%')
    expect(gap(180)).toBe('0%')
  })

  it('takes its colour from the status, or from a token name', () => {
    const bar = (props: Record<string, unknown>) => mount(IProgress, { props, ...plugin }).get('[data-part="bar"]').classes().find((c) => c.startsWith('bg-'))
    expect(bar({ percent: 30 })).toBe('bg-primary-mark')
    expect(bar({ percent: 100 })).toBe('bg-success-mark')
    expect(bar({ percent: 30, status: 'exception' })).toBe('bg-danger-mark')
    expect(bar({ percent: 30, status: 'success' })).toBe('bg-success-mark')
    expect(bar({ percent: 30, strokeColor: 'warning' })).toBe('bg-warning-mark')
    // A raw colour is not a token: the default colour is used.
    expect(bar({ percent: 30, strokeColor: '#ff0000' })).toBe('bg-primary-mark')
  })

  it('draws a circle with the same semantics', () => {
    const w = mount(IProgress, { props: { type: 'circle', percent: 25, size: 'small' }, ...plugin })
    expect(w.attributes('role')).toBe('progressbar')
    const bar = w.get<SVGCircleElement>('[data-part="bar"]')
    // A quarter of the ring is drawn: the offset is three quarters of the circumference.
    const [dash, offset] = [Number(bar.attributes('stroke-dasharray')), Number(bar.element.style.strokeDashoffset)]
    expect(offset / dash).toBeCloseTo(0.75, 5)
    expect(w.get('[data-part="info"]').text()).toBe('25%')
    expect(w.classes()).toContain('size-20')
  })
})

describe('IStatistic', () => {
  it('statistic matches its contract', () => expectContract(IStatistic, 'statistic'))

  it('formats the value for the locale, with precision, prefix and suffix', () => {
    const w = mount(IStatistic, { props: { title: 'Revenue', value: 1234567.891, precision: 2, prefix: '$', suffix: 'USD', valueStyle: { color: 'rgb(0, 128, 0)' } }, ...plugin })
    expect(w.get('[data-part="title"]').text()).toBe('Revenue')
    expect(w.get('[data-part="value"]').text().replace(/\s+/g, '')).toBe('$1,234,567.89USD')
    expect(w.get<HTMLElement>('[data-part="value"]').element.style.color).toBe('rgb(0, 128, 0)')
    const vi = mount(IStatistic, { props: { value: 1234.5 }, global: { plugins: [[IspaElement, { locale: () => 'vi-VN' }]] } })
    expect(vi.get('[data-part="value"]').text()).toBe('1.234,5')
    // Not a number: shown as it is. Numeric strings are numbers.
    expect(mount(IStatistic, { props: { value: 'N/A' }, ...plugin }).get('[data-part="value"]').text()).toBe('N/A')
    expect(mount(IStatistic, { props: { value: '2500' }, ...plugin }).get('[data-part="value"]').text()).toBe('2,500')
    expect(mount(IStatistic, { props: { value: 7 }, slots: { prefix: '<i data-testid="p" />', title: '<b>Slot title</b>' }, ...plugin }).find('[data-testid="p"]').exists()).toBe(true)
  })
})

describe('0.x props on the phase 1 components', () => {
  it('alert: error is danger, message alone is the message, with a description it is the heading', () => {
    const alone = mount(IAlert, { props: { variant: 'error', message: 'Could not save' } })
    expect(alone.classes()).toContain('bg-danger-soft')
    expect(alone.attributes('role')).toBe('alert')
    expect(alone.find('[data-part="title"]').exists()).toBe(false)
    expect(alone.get('[data-part="message"]').text()).toBe('Could not save')

    const both = mount(IAlert, { props: { type: 'warning', message: 'Storage almost full', description: 'You have used 9.4 of 10 GB.' } })
    expect(both.get('[data-part="title"]').text()).toBe('Storage almost full')
    expect(both.get('[data-part="message"]').text()).toBe('You have used 9.4 of 10 GB.')
    const slotted = mount(IAlert, { props: { message: 'Heading' }, slots: { default: 'Body from the slot' } })
    expect(slotted.get('[data-part="title"]').text()).toBe('Heading')
    expect(slotted.get('[data-part="message"]').text()).toBe('Body from the slot')
  })

  it('alert: showIcon false leaves the icon out, and the action slot sits before the dismiss button', () => {
    expect(mount(IAlert, { props: { message: 'Plain', showIcon: false } }).find('svg').exists()).toBe(false)
    expect(mount(IAlert, { props: { message: 'Plain' } }).find('svg').exists()).toBe(true)
    const w = mount(IAlert, { props: { message: 'New version', dismissible: true }, slots: { action: '<button data-testid="act">Reload</button>' }, global: { plugins: [IspaElement] } })
    const buttons = w.findAll('button')
    expect(buttons[0]!.attributes('data-testid')).toBe('act')
    expect(buttons[1]!.attributes('aria-label')).toBe('Dismiss')
    expect(w.find('[data-part="action"]').exists()).toBe(true)
  })

  it('skeleton: paragraph rows add the title line', () => {
    const lines = (props: Record<string, unknown>) => mount(ISkeleton, { props, global: { plugins: [IspaElement] } }).findAll('[data-part="line"]').length
    expect(lines({ active: true, paragraph: { rows: 4 } })).toBe(5)
    expect(lines({ paragraph: { rows: 4 }, title: false })).toBe(4)
    expect(lines({ rows: 6 })).toBe(6)
    expect(lines({ lines: 2 })).toBe(2)
    expect(lines({})).toBe(3)
  })

  it('switch: loading shows a ring and blocks the toggle', async () => {
    const w = mount(ISwitch, { props: { modelValue: false, loading: true } })
    const control = w.get('[role="switch"]')
    expect(control.attributes('aria-busy')).toBe('true')
    expect([control.attributes('disabled'), control.attributes('aria-disabled')]).toEqual([undefined, 'true'])
    expect(w.find('[data-part="spinner"]').exists()).toBe(true)
    await control.trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await w.setProps({ loading: false })
    await flushPromises()
    expect(w.find('[data-part="spinner"]').exists()).toBe(false)
    expect(w.get('[role="switch"]').attributes('aria-busy')).toBeUndefined()
  })

  describe('a failed progress', () => {
    it('is told by an icon and in words, not by colour only', () => {
      const w = mount(IProgress, { props: { percent: 40, status: 'exception' }, ...plugin })
      expect(w.find('[data-part="failed"]').exists()).toBe(true)
      expect(w.attributes('aria-valuetext')).toBe('40%, failed')
      expect(mount(IProgress, { props: { percent: 40, strokeColor: 'danger' }, ...plugin }).attributes('aria-valuetext')).toBeUndefined()
    })
  })
})
