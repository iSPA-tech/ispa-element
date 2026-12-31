import { createSSRApp, h, nextTick, type App, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IAutoComplete, ICascader, IDatePicker, IDropdown, IPopconfirm, IPopover, IRangePicker, ISelect, ITimePicker, ITimeRangePicker, ITooltip } from '../src/index'

let app: App | undefined
afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const options = [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]
const trigger = () => h('button', { type: 'button' }, 'Open')

/** Draws on a server without a document, then lets the page take over the markup. Returns what Vue had to say. */
async function takeOver(component: Component, props: Record<string, unknown>, slots?: Record<string, () => unknown>) {
  const page = { render: () => h('main', [h(component as never, props, slots as never)]) }
  vi.stubGlobal('document', undefined)
  const html = await renderToString(createSSRApp(page))
  vi.unstubAllGlobals()
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.append(host)
  const said: string[] = []
  vi.spyOn(console, 'error').mockImplementation((...text) => void said.push(text.join(' ')))
  vi.spyOn(console, 'warn').mockImplementation((...text) => void said.push(text.join(' ')))
  const first = host.querySelector('main')!.firstElementChild
  app = createSSRApp(page)
  app.mount(host)
  await nextTick()
  expect(host.querySelector('main')!.firstElementChild).toBe(first)
  return said.filter((text) => /hydrat|mismatch/i.test(text))
}

describe('markup of a server is taken over without a mismatch', () => {
  it.each<[string, Component, Record<string, unknown>, Record<string, () => unknown>?]>([
    ['auto-complete', IAutoComplete, { options }],
    ['cascader', ICascader, { options }],
    ['date-picker', IDatePicker, { id: 'day', modelValue: '2026-12-14', valueFormat: 'YYYY-MM-DD' }],
    ['dropdown', IDropdown, {}, { default: trigger, overlay: () => 'Menu' }],
    ['popconfirm', IPopconfirm, { title: 'Sure?' }, { default: trigger }],
    ['popover', IPopover, {}, { default: trigger, content: () => 'More' }],
    ['range-picker', IRangePicker, {}],
    ['select', ISelect, { options, modelValue: 1 }],
    ['time-picker', ITimePicker, {}],
    ['time-range-picker', ITimeRangePicker, {}],
    ['tooltip', ITooltip, { title: 'Help' }, { default: trigger }],
  ])('%s', async (_name, component, props, slots) => {
    expect(await takeOver(component, props, slots)).toEqual([])
  })

  it('and the panel opens afterwards, also when it is open from the start', async () => {
    expect(await takeOver(IPopover, {}, { default: trigger, content: () => 'More' })).toEqual([])
    document.querySelector('button')!.click()
    await vi.waitFor(() => expect(document.body.textContent).toContain('More'))
    app!.unmount()
    app = undefined
    document.body.innerHTML = ''
    expect(await takeOver(IPopover, { modelValue: true }, { default: trigger, content: () => 'From the start' })).toEqual([])
    await vi.waitFor(() => expect(document.body.textContent).toContain('From the start'))
  })

  it('and a tooltip that is open from the start describes its trigger', async () => {
    expect(await takeOver(ITooltip, { title: 'Help', open: true }, { default: trigger })).toEqual([])
    await vi.waitFor(() => expect(document.body.textContent).toContain('Help'))
    await nextTick()
    const id = document.querySelector('button')!.getAttribute('aria-describedby')
    expect(id && document.getElementById(id)!.textContent).toContain('Help')
  })
})
