import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import ICard from '../src/components/i-card.vue'
import ICollapse from '../src/components/i-collapse.vue'
import ICollapsePanel from '../src/components/i-collapse-panel.vue'
import IDescriptions from '../src/components/i-descriptions.vue'
import IDescriptionsItem from '../src/components/i-descriptions-item.vue'
import ITabPanel from '../src/components/i-tab-panel.vue'
import ITabs from '../src/components/i-tabs.vue'
import { expectContract } from './contract.ts'

const components = { ICard, ICollapse, ICollapsePanel, IDescriptions, IDescriptionsItem, ITabPanel, ITabs }
const wrappers: Array<{ unmount(): void }> = []
function mountTemplate(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const w = mount({ components, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('contracts', () => {
  it('matches the contract of every container', () => {
    expectContract(ITabs, 'tabs')
    expectContract(ITabPanel, 'tab-panel')
    expectContract(ICard, 'card')
    expectContract(ICollapse, 'collapse')
    expectContract(ICollapsePanel, 'collapse-panel')
    expectContract(IDescriptions, 'descriptions')
    expectContract(IDescriptionsItem, 'descriptions-item')
  })
})

// ---------------------------------------------------------------------------------------------------- tabs

const TABS = `
  <ITabs v-model="tab" aria-label="Account" v-bind="props" @change="onChange">
    <ITabPanel key="a" tab="Profile"><p id="pa">Profile body</p></ITabPanel>
    <ITabPanel key="b" tab="Billing" disabled><p id="pb">Billing body</p></ITabPanel>
    <ITabPanel key="c" tab="Security"><p id="pc">Security body</p></ITabPanel>
    <ITabPanel key="d" tab="Team"><p id="pd">Team body</p></ITabPanel>
  </ITabs>`

function mountTabs(initial: string | undefined = 'a', props: Record<string, unknown> = {}, template = TABS) {
  const tab = ref<string | number | undefined>(initial)
  const onChange = vi.fn()
  const w = mountTemplate(template, () => ({ tab, props, onChange }))
  const tabs = () => w.findAll('[role="tab"]')
  const panels = () => w.findAll('[role="tabpanel"]')
  return { w, tab, onChange, tabs, panels }
}
const key = (name: string, extra: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra })

describe('ITabs', () => {
  it('shows the first enabled tab when the key matches no panel', () => {
    const { w } = mountTabs('gone')
    expect(w.findAll('[role="tab"]').map((t) => t.attributes('aria-selected')).filter((v) => v === 'true')).toHaveLength(1)
    expect(w.findAll('[role="tabpanel"]').filter((p) => p.attributes('hidden') === undefined)).toHaveLength(1)
  })
  it('tabs roving focus and Home/End', async () => {
    const { w, tab, tabs, onChange } = mountTabs('a')
    // One tab stop, on the chosen tab.
    expect(tabs().map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
    ;(tabs()[0]!.element as HTMLElement).focus()
    // ArrowRight skips the disabled tab and moves the focus only: the choice stays.
    tabs()[0]!.element.dispatchEvent(key('ArrowRight'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[2]!.element)
    expect(tab.value).toBe('a')
    expect(onChange).not.toHaveBeenCalled()
    expect(tabs().map((t) => t.attributes('tabindex'))).toEqual(['-1', '-1', '0', '-1'])
    // End and Home go to the ends; ArrowLeft on the first wraps to the last.
    tabs()[2]!.element.dispatchEvent(key('End'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[3]!.element)
    tabs()[3]!.element.dispatchEvent(key('Home'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[0]!.element)
    tabs()[0]!.element.dispatchEvent(key('ArrowLeft'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[3]!.element)
    // ArrowDown goes forward and wraps, ArrowUp goes back.
    tabs()[3]!.element.dispatchEvent(key('ArrowDown'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[0]!.element)
    tabs()[0]!.element.dispatchEvent(key('ArrowUp'))
    await nextTick()
    expect(document.activeElement).toBe(tabs()[3]!.element)
    // Leaving the bar puts the tab stop back on the chosen tab.
    tabs()[3]!.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }))
    await nextTick()
    expect(tabs().map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
    w.unmount()
  })

  it('chooses with Enter and Space on the focused tab', async () => {
    const { tab, tabs, onChange } = mountTabs('a')
    tabs()[0]!.element.dispatchEvent(key('ArrowRight'))
    await nextTick()
    const enter = key('Enter')
    tabs()[2]!.element.dispatchEvent(enter)
    await nextTick()
    expect(enter.defaultPrevented).toBe(true)
    expect(tab.value).toBe('c')
    expect(onChange).toHaveBeenLastCalledWith('c')
    tabs()[3]!.element.dispatchEvent(key(' '))
    await nextTick()
    expect(tab.value).toBe('d')
  })

  it('emits update and change once per new tab, and nothing for the chosen or a disabled tab', async () => {
    const { tab, tabs, onChange } = mountTabs('a')
    await tabs()[2]!.trigger('click')
    expect(tab.value).toBe('c')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('c')
    await tabs()[2]!.trigger('click')
    await tabs()[1]!.trigger('click')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(tab.value).toBe('c')
  })

  it('reads keys from the vnodes, in the type the page gave them', async () => {
    const template = `
      <ITabs v-model="tab" @change="onChange">
        <ITabPanel v-for="n in [1, 2, 3]" :key="n" :tab="'Step ' + n">Body {{ n }}</ITabPanel>
        <ITabPanel v-if="false" key="hidden" tab="Hidden">x</ITabPanel>
      </ITabs>`
    // A string model matches a number key, and the emitted key is the number.
    const { w, tab, tabs, panels, onChange } = mountTabs('2', {}, template)
    expect(tabs().map((t) => t.text())).toEqual(['Step 1', 'Step 2', 'Step 3'])
    expect(tabs()[1]!.attributes('aria-selected')).toBe('true')
    expect(panels()[1]!.text()).toBe('Body 2')
    await tabs()[2]!.trigger('click')
    expect(onChange).toHaveBeenCalledWith(3)
    expect(tab.value).toBe(3)
    // A panel without a key gets its position.
    const bare = mountTemplate(`<ITabs><ITabPanel tab="One">1</ITabPanel><ITabPanel tab="Two">2</ITabPanel></ITabs>`)
    expect(bare.findAll('[role="tab"]').map((t) => t.attributes('aria-selected'))).toEqual(['true', 'false'])
    w.unmount()
  })

  it('wires tablist, tab and tabpanel together', () => {
    const { w, tabs, panels } = mountTabs('c')
    expect(w.get('[role="tablist"]').attributes('aria-orientation')).toBe('horizontal')
    expect(tabs().map((t) => t.attributes('aria-selected'))).toEqual(['false', 'false', 'true', 'false'])
    expect(tabs()[1]!.attributes('aria-disabled')).toBe('true')
    const ids = new Set(tabs().map((t) => t.attributes('id')))
    expect(ids.size).toBe(4)
    for (const [i, t] of tabs().entries()) {
      const panel = w.get(`[id="${t.attributes('aria-controls')}"]`)
      expect(panel.attributes('role')).toBe('tabpanel')
      expect(panel.attributes('aria-labelledby')).toBe(t.attributes('id'))
      expect(panel.attributes('hidden') !== undefined).toBe(i !== 2)
    }
    // Only the chosen panel is shown, and it is a tab stop for the content.
    expect(panels().filter((p) => p.attributes('hidden') === undefined)).toHaveLength(1)
    expect(w.get('[role="tabpanel"]:not([hidden])').attributes('tabindex')).toBe('0')
  })

  it('builds a panel on first visit and keeps it, hidden, afterwards', async () => {
    const { w, tabs } = mountTabs('a')
    expect(w.find('#pa').exists()).toBe(true)
    expect(w.find('#pc').exists()).toBe(false)
    await tabs()[2]!.trigger('click')
    expect(w.find('#pc').exists()).toBe(true)
    // The first panel is still in the page, hidden, so its state survives.
    expect(w.find('#pa').exists()).toBe(true)
    expect(w.get('#pa').element.closest('[role="tabpanel"]')!.hasAttribute('hidden')).toBe(true)
  })

  it('uses the tab slot for the label and starts on the first enabled tab without v-model', () => {
    const w = mountTemplate(`
      <ITabs>
        <ITabPanel key="x" tab="Off" disabled>x</ITabPanel>
        <ITabPanel key="y"><template #tab><b id="rich">Inbox</b> 3</template>y</ITabPanel>
      </ITabs>`)
    expect(w.get('#rich').element.closest('[role="tab"]')!.getAttribute('aria-selected')).toBe('true')
  })

  it('has the old admin footprints on the bar and the tabs', () => {
    const base = mountTabs('a')
    const bar = base.w.get('[role="tablist"]')
    // 32px between tabs, 16px under the bar, a 1px line.
    expect(bar.classes()).toEqual(expect.arrayContaining(['gap-8', 'border-b']))
    expect(base.tabs()[0]!.classes()).toEqual(expect.arrayContaining(['py-3', 'text-sm']))
    const large = mountTabs('a', { size: 'lg' })
    expect(large.tabs()[0]!.classes()).toEqual(expect.arrayContaining(['py-4', 'text-base']))
    const small = mountTabs('a', { size: 'xs' })
    expect(small.tabs()[0]!.classes()).toContain('py-2')
    const card = mountTabs('a', { type: 'card' })
    expect(card.tabs()[0]!.classes()).toEqual(expect.arrayContaining(['px-4', 'py-2', 'rounded-t-lg', 'bg-surface-sunken']))
  })
})

// ---------------------------------------------------------------------------------------------------- card

describe('ICard', () => {
  it('shows the bar for a title, an extra, or either slot', () => {
    const none = mountTemplate(`<ICard>Body</ICard>`)
    expect(none.find('[data-part="head"]').exists()).toBe(false)
    const prop = mountTemplate(`<ICard title="Delivery" extra="Edit">Body</ICard>`)
    expect(prop.get('[data-part="title"]').text()).toBe('Delivery')
    expect(prop.get('[data-part="extra"]').text()).toBe('Edit')
    const slots = mountTemplate(`<ICard><template #title><h2>Slot title</h2></template><template #extra><a href="#">More</a></template>Body</ICard>`)
    expect(slots.get('[data-part="title"] h2').text()).toBe('Slot title')
    expect(slots.get('[data-part="extra"] a').text()).toBe('More')
    const onlySlotExtra = mountTemplate(`<ICard><template #extra>x</template>Body</ICard>`)
    expect(onlySlotExtra.find('[data-part="head"]').exists()).toBe(true)
  })

  it('card size classes follow the old admin', () => {
    const base = mountTemplate(`<ICard title="T">Body</ICard>`)
    expect(base.get('[data-part="head"]').classes()).toEqual(expect.arrayContaining(['min-h-14', 'px-6', 'border-b']))
    expect(base.get('[data-part="title"]').classes()).toEqual(expect.arrayContaining(['text-base', 'font-semibold']))
    expect(base.get('[data-part="body"]').classes()).toContain('p-6')
    expect(base.classes()).toEqual(expect.arrayContaining(['rounded-lg', 'border', 'bg-surface']))
    const small = mountTemplate(`<ICard title="T" size="small">Body</ICard>`)
    expect(small.get('[data-part="head"]').classes()).toEqual(expect.arrayContaining(['min-h-[38px]', 'px-3']))
    expect(small.get('[data-part="title"]').classes()).toContain('text-sm')
    expect(small.get('[data-part="body"]').classes()).toContain('p-3')
  })

  it('drops the outline with bordered false, and the page class stays on the root', () => {
    const w = mountTemplate(`<ICard :bordered="false" class="mb-4" title="T">Body</ICard>`)
    expect(w.classes()).toContain('mb-4')
    expect(w.classes()).not.toContain('border')
  })

  it('shows a skeleton instead of the content while loading', async () => {
    const loading = ref(true)
    const w = mountTemplate(`<ICard title="T" :loading="loading"><p id="content">Body</p></ICard>`, () => ({ loading }))
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.find('[data-part="line"]').exists()).toBe(true)
    expect(w.find('#content').exists()).toBe(false)
    loading.value = false
    await nextTick()
    expect(w.find('#content').exists()).toBe(true)
    expect(w.attributes('aria-busy')).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------------------------------- collapse

const COLLAPSE = `
  <ICollapse v-model="open" v-bind="props" @change="onChange">
    <ICollapsePanel key="a" header="Shipping"><p id="ca">Shipping body</p></ICollapsePanel>
    <ICollapsePanel key="b"><template #header><b id="hb">Billing</b></template><template #extra><i id="xb">extra</i></template><p id="cb">Billing body</p></ICollapsePanel>
    <ICollapsePanel key="c" header="Returns"><p id="cc">Returns body</p></ICollapsePanel>
  </ICollapse>`

function mountCollapse(initial: unknown = [], props: Record<string, unknown> = {}, template = COLLAPSE) {
  const open = ref(initial)
  const onChange = vi.fn()
  const w = mountTemplate(template, () => ({ open, props, onChange }))
  const headers = () => w.findAll('[data-part="header"]')
  const expanded = () => headers().map((h) => h.get('button').attributes('aria-expanded'))
  return { w, open, onChange, headers, expanded }
}

describe('ICollapse', () => {
  it('follows an array that the page changes in place', async () => {
    const open = ref<string[]>([])
    const w = mountTemplate('<ICollapse v-model="open"><ICollapsePanel key="a" header="A">a</ICollapsePanel></ICollapse>', () => ({ open }))
    open.value.push('a')
    await nextTick()
    expect(w.get('button').attributes('aria-expanded')).toBe('true')
  })

  it('v-model holds an array of keys, or reads a string as one open panel', async () => {
    const { w, open, headers, expanded, onChange } = mountCollapse(['a'])
    expect(expanded()).toEqual(['true', 'false', 'false'])
    await headers()[1]!.trigger('click')
    expect(open.value).toEqual(['a', 'b'])
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'])
    await headers()[0]!.trigger('click')
    expect(open.value).toEqual(['b'])
    expect(expanded()).toEqual(['false', 'true', 'false'])
    // A string, as a page with one open panel writes it.
    const single = mountCollapse('c')
    expect(single.expanded()).toEqual(['false', 'false', 'true'])
    // A number key matches by its text.
    const numbers = mountCollapse([2], {}, `<ICollapse v-model="open"><ICollapsePanel :key="1" header="One">1</ICollapsePanel><ICollapsePanel :key="2" header="Two">2</ICollapsePanel></ICollapse>`)
    expect(numbers.expanded()).toEqual(['false', 'true'])
    w.unmount()
  })

  it('accordion keeps one open', async () => {
    const { open, headers, expanded, onChange } = mountCollapse('a', { accordion: true })
    expect(expanded()).toEqual(['true', 'false', 'false'])
    await headers()[1]!.trigger('click')
    // The value is one key, and the first panel closed.
    expect(open.value).toBe('b')
    expect(onChange).toHaveBeenLastCalledWith('b')
    expect(expanded()).toEqual(['false', 'true', 'false'])
    await headers()[2]!.trigger('click')
    expect(open.value).toBe('c')
    expect(expanded()).toEqual(['false', 'false', 'true'])
    // Choosing the open panel closes it, and the value is undefined.
    await headers()[2]!.trigger('click')
    expect(open.value).toBeUndefined()
    expect(expanded()).toEqual(['false', 'false', 'false'])
  })

  it('accordion with an array model opens only the first key', () => {
    const { expanded } = mountCollapse(['b', 'c'], { accordion: true })
    expect(expanded()).toEqual(['false', 'true', 'false'])
  })

  it('keeps its own state without v-model', async () => {
    const w = mountTemplate(`<ICollapse><ICollapsePanel key="a" header="A">a</ICollapsePanel><ICollapsePanel key="b" header="B">b</ICollapsePanel></ICollapse>`)
    const buttons = () => w.findAll('button')
    expect(buttons().map((b) => b.attributes('aria-expanded'))).toEqual(['false', 'false'])
    await buttons()[1]!.trigger('click')
    expect(buttons().map((b) => b.attributes('aria-expanded'))).toEqual(['false', 'true'])
  })

  it('draws the header with a button, the header slot, the extra slot and a region', async () => {
    const { w, headers } = mountCollapse(['b'])
    const button = headers()[1]!.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.find('#hb').exists()).toBe(true)
    expect(headers()[1]!.find('#xb').exists()).toBe(true)
    // The extra is not inside the button, so the button has no other control in it.
    expect(button.find('#xb').exists()).toBe(false)
    const region = w.get(`[id="${button.attributes('aria-controls')}"]`)
    expect(region.attributes('role')).toBe('region')
    expect(region.attributes('aria-labelledby')).toBe(button.attributes('id'))
    // A click on the extra toggles the panel.
    await headers()[1]!.get('#xb').trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('builds content on first open and keeps it hidden afterwards', async () => {
    const { w, headers } = mountCollapse([])
    expect(w.find('#ca').exists()).toBe(false)
    await headers()[0]!.trigger('click')
    expect(w.find('#ca').exists()).toBe(true)
    await headers()[0]!.trigger('click')
    expect(w.find('#ca').exists()).toBe(true)
    expect(w.get('#ca').element.closest('[role="region"]')!.hasAttribute('hidden')).toBe(true)
  })

  it('has the old admin footprints, with bordered, ghost and size', () => {
    const base = mountCollapse([])
    expect(base.w.classes()).toEqual(expect.arrayContaining(['rounded-lg', 'border', 'bg-surface-sunken']))
    expect(base.headers()[0]!.classes()).toEqual(expect.arrayContaining(['px-4', 'py-3']))
    const open = mountCollapse(['a'])
    expect(open.w.get('[data-part="content"]').classes()).toEqual(expect.arrayContaining(['p-4']))
    expect(open.w.get('[data-part="arrow"]').classes()).toEqual(expect.arrayContaining(['size-3', 'rotate-90']))
    const closed = mountCollapse([])
    expect(closed.w.get('[data-part="arrow"]').classes()).not.toContain('rotate-90')
    const borderless = mountCollapse([], { bordered: false })
    expect(borderless.w.classes()).not.toContain('border')
    const ghost = mountCollapse(['a'], { ghost: true })
    expect(ghost.w.classes()).toEqual(expect.arrayContaining(['bg-transparent']))
    expect(ghost.w.classes()).not.toContain('border')
    const small = mountCollapse([], { size: 'xs' })
    expect(small.headers()[0]!.classes()).toEqual(expect.arrayContaining(['px-3', 'py-2']))
    const large = mountCollapse([], { size: 'lg' })
    expect(large.headers()[0]!.classes()).toEqual(expect.arrayContaining(['px-6', 'py-4']))
  })
})

// ---------------------------------------------------------------------------------------------------- descriptions

/** A matchMedia whose answers follow a width the test sets, and that tells its listeners when it changes. */
function stubScreens(initial: number) {
  let width = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      const min = /min-width:\s*([\d.]+)px/.exec(query)
      const max = /max-width:\s*([\d.]+)px/.exec(query)
      return {
        media: query,
        get matches() {
          return (min ? width >= Number(min[1]) : true) && (max ? width <= Number(max[1]) : true)
        },
        addEventListener: (_type: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_type: string, cb: () => void) => listeners.delete(cb),
      }
    }),
  )
  return {
    resize: async (next: number) => {
      width = next
      for (const cb of [...listeners]) cb()
      await nextTick()
    },
    listeners,
  }
}
const cells = (w: ReturnType<typeof mountTemplate>) => w.findAll('tr').map((tr) => tr.findAll('td, th').length)
const rowsOf = (w: ReturnType<typeof mountTemplate>) => w.findAll('tr').length

const ITEMS = (n: number) => Array.from({ length: n }, (_, i) => `<IDescriptionsItem label="L${i + 1}">V${i + 1}</IDescriptionsItem>`).join('')

describe('IDescriptions', () => {
  it('descriptions responsive columns', async () => {
    const screens = stubScreens(500)
    const w = mountTemplate(`<IDescriptions :column="{ xs: 1, sm: 2, md: 3 }">${ITEMS(6)}</IDescriptions>`)
    // 500px is xs: one item a row.
    expect(rowsOf(w)).toBe(6)
    await screens.resize(600)
    expect(rowsOf(w)).toBe(3)
    await screens.resize(800)
    expect(rowsOf(w)).toBe(2)
    // Wider than every entry: the largest entry that matches, here md.
    await screens.resize(1700)
    expect(rowsOf(w)).toBe(2)
    // The listeners are removed with the component.
    w.unmount()
    wrappers.pop()
    expect(screens.listeners.size).toBe(0)
  })

  it('uses a number as it is, and the default object when column is not given', async () => {
    const screens = stubScreens(1300)
    const fixed = mountTemplate(`<IDescriptions :column="2">${ITEMS(4)}</IDescriptions>`)
    expect(rowsOf(fixed)).toBe(2)
    await screens.resize(300)
    expect(rowsOf(fixed)).toBe(2)
    const dflt = mountTemplate(`<IDescriptions>${ITEMS(6)}</IDescriptions>`)
    // 300px: one column. The default is { md: 3, sm: 2, xs: 1 }.
    expect(rowsOf(dflt)).toBe(6)
    await screens.resize(700)
    expect(rowsOf(dflt)).toBe(3)
    await screens.resize(1300)
    expect(rowsOf(dflt)).toBe(2)
  })

  it('works without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined)
    const w = mountTemplate(`<IDescriptions :column="{ xs: 1 }">${ITEMS(3)}</IDescriptions>`)
    // No screen is known: three columns, the fallback.
    expect(rowsOf(w)).toBe(1)
  })

  it('spans items over columns and stretches the last item of a row', () => {
    stubScreens(1300)
    const w = mountTemplate(`
      <IDescriptions :column="3">
        <IDescriptionsItem label="A">a</IDescriptionsItem>
        <IDescriptionsItem label="B" :span="2">b</IDescriptionsItem>
        <IDescriptionsItem label="C">c</IDescriptionsItem>
        <IDescriptionsItem label="D">d</IDescriptionsItem>
      </IDescriptions>`)
    const rows = w.findAll('tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.findAll('td').map((td) => td.attributes('colspan'))).toEqual(['1', '2'])
    // The last item has span 1 and 2 columns left: it takes them.
    expect(rows[1]!.findAll('td').map((td) => td.attributes('colspan'))).toEqual(['1', '2'])
    // A span wider than the table is cut to the table.
    const wide = mountTemplate(`<IDescriptions :column="2"><IDescriptionsItem label="A" :span="5">a</IDescriptionsItem><IDescriptionsItem label="B">b</IDescriptionsItem></IDescriptions>`)
    expect(wide.findAll('td').map((td) => td.attributes('colspan'))).toEqual(['2', '2'])
  })

  it('bordered draws a real table with a row header and a cell for each pair', () => {
    stubScreens(1300)
    const w = mountTemplate(`
      <IDescriptions bordered :column="2">
        <IDescriptionsItem label="Name">Linh</IDescriptionsItem>
        <IDescriptionsItem label="City">Hue</IDescriptionsItem>
        <IDescriptionsItem :span="2"><template #label><b id="lb">Notes</b></template>Long</IDescriptionsItem>
      </IDescriptions>`)
    expect(w.find('table').exists()).toBe(true)
    const rows = w.findAll('tr')
    expect(rows).toHaveLength(2)
    const first = rows[0]!.findAll('th, td')
    expect(first.map((c) => c.element.tagName)).toEqual(['TH', 'TD', 'TH', 'TD'])
    expect(first[0]!.attributes('scope')).toBe('row')
    expect(first[0]!.text()).toBe('Name')
    expect(first[1]!.text()).toBe('Linh')
    expect(first[0]!.classes()).toEqual(expect.arrayContaining(['bg-surface-sunken', 'px-6', 'py-4', 'font-normal']))
    expect(first[1]!.classes()).toEqual(expect.arrayContaining(['px-6', 'py-4']))
    // A span of 2 gives the value cell the two columns' worth of cells: label cell + 3.
    const second = rows[1]!.findAll('th, td')
    expect(second[0]!.find('#lb').exists()).toBe(true)
    expect(second[1]!.attributes('colspan')).toBe('3')
    expect(w.classes()).toEqual(expect.arrayContaining(['rounded-lg', 'border', 'overflow-x-auto']))
    // Sizes change the cell padding.
    const middle = mountTemplate(`<IDescriptions bordered size="middle" :column="1"><IDescriptionsItem label="A">a</IDescriptionsItem></IDescriptions>`)
    expect(middle.get('th').classes()).toEqual(expect.arrayContaining(['px-6', 'py-3']))
    const small = mountTemplate(`<IDescriptions bordered size="small" :column="1"><IDescriptionsItem label="A">a</IDescriptionsItem></IDescriptions>`)
    expect(small.get('th').classes()).toEqual(expect.arrayContaining(['px-4', 'py-2']))
  })

  it('without a border each pair is one cell with a colon after the label', () => {
    stubScreens(1300)
    const w = mountTemplate(`<IDescriptions :column="2">${ITEMS(2)}<IDescriptionsItem>No label</IDescriptionsItem></IDescriptions>`)
    expect(w.find('th').exists()).toBe(false)
    const first = w.get('td')
    expect(first.get('[data-part="label"]').text()).toBe('L1')
    expect(first.get('[data-part="label"]').classes()).toContain("after:content-[':']")
    expect(first.get('[data-part="content"]').text()).toBe('V1')
    // 16px under each item, 12px middle, 8px small.
    expect(first.classes()).toContain('pb-4')
    // An item without a label has no colon.
    const bare = w.findAll('td')[2]!
    expect(bare.find('[data-part="label"]').exists()).toBe(false)
    const middle = mountTemplate(`<IDescriptions size="middle" :column="1">${ITEMS(1)}</IDescriptions>`)
    expect(middle.get('td').classes()).toContain('pb-3')
    const small = mountTemplate(`<IDescriptions size="small" :column="1">${ITEMS(1)}</IDescriptions>`)
    expect(small.get('td').classes()).toContain('pb-2')
  })

  it('reads items inside v-for and v-if, and updates when the list changes', async () => {
    stubScreens(1300)
    const list = ref(['a', 'b'])
    const w = mountTemplate(
      `<IDescriptions :column="1"><IDescriptionsItem v-for="x in list" :key="x" :label="x">{{ x }}</IDescriptionsItem><IDescriptionsItem v-if="false" label="no">no</IDescriptionsItem></IDescriptions>`,
      () => ({ list }),
    )
    expect(rowsOf(w)).toBe(2)
    list.value = ['a', 'b', 'c']
    await nextTick()
    expect(cells(w)).toEqual([1, 1, 1])
  })

  it('forceRender builds the content of a closed panel, hidden', () => {
    const forced = mountCollapse(
      [],
      {},
      `<ICollapse v-model="open"><ICollapsePanel key="a" header="A" force-render><p id="fa">A body</p></ICollapsePanel><ICollapsePanel key="b" header="B"><p id="fb">B body</p></ICollapsePanel></ICollapse>`,
    )
    expect(forced.w.find('#fa').exists()).toBe(true)
    expect(forced.w.get('#fa').element.closest('[role="region"]')!.hasAttribute('hidden')).toBe(true)
    expect(forced.w.find('#fb').exists()).toBe(false)
  })
})
