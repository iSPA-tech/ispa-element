import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { IAutoComplete, IForm, IFormItem, IInput, IInputNumber, ISelect, ISelectOptGroup, ISelectOption, ITextarea, IspaElement } from '../src/index.ts'
import { CONTROL_HEIGHT } from '../src/control-size.ts'
import { expectContract } from './contract.ts'

const FRUIT = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry', disabled: true },
  { label: 'Date', value: 'date' },
]

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount({ components: { ISelect, ISelectOption, ISelectOptGroup, IAutoComplete }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
type W = ReturnType<typeof mountWith>
const combo = (w: W) => w.get<HTMLInputElement>('input[role="combobox"]')
const listbox = () => document.body.querySelector<HTMLElement>('[role="listbox"]')
const options = () => Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'))
const labels = () => options().map((option) => option.textContent!.trim())
const press = async (w: W, key: string, init: KeyboardEventInit = {}) => {
  await combo(w).trigger('keydown', { key, ...init })
  await flushPromises()
}
const type = async (w: W, text: string) => {
  await combo(w).setValue(text)
  await flushPromises()
}
const open = async (w: W) => {
  await w.get('[data-part="selector"]').trigger('mousedown')
  await flushPromises()
}
const pick = async (index: number) => {
  options()[index]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('ISelect', () => {
  it('shows the chosen label, opens a listbox and chooses with the pointer', async () => {
    const value = ref<string | undefined>('banana')
    const onChange = vi.fn()
    const w = mountWith('<ISelect v-model="value" :options="options" placeholder="Pick a fruit" aria-label="Fruit" @change="onChange" />', { value, options: FRUIT, onChange })
    expect(w.get('[data-part="value"]').text()).toBe('Banana')
    expect(combo(w).attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-haspopup': 'listbox', 'aria-label': 'Fruit' })
    expect(listbox()).toBeNull()

    await open(w)
    expect(combo(w).attributes('aria-expanded')).toBe('true')
    expect(listbox()!.id).toBe(combo(w).attributes('aria-controls'))
    expect(labels()).toEqual(['Apple', 'Banana', 'Cherry', 'Date'])
    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false'])
    expect(options()[2]!.getAttribute('aria-disabled')).toBe('true')
    // The chosen option is the active one when the list opens.
    expect(combo(w).attributes('aria-activedescendant')).toBe(options()[1]!.id)

    await pick(3)
    expect(value.value).toBe('date')
    // change carries the value and the option.
    expect(onChange).toHaveBeenCalledWith('date', expect.objectContaining({ value: 'date', label: 'Date' }))
    expect(listbox()).toBeNull()
    expect(w.get('[data-part="value"]').text()).toBe('Date')
    // A disabled option cannot be chosen.
    await open(w)
    await pick(2)
    expect(value.value).toBe('date')
  })

  it('keyboard: arrows open and move, Enter chooses, Tab closes', async () => {
    const value = ref<string | undefined>(undefined)
    const w = mountWith('<ISelect v-model="value" :options="options" placeholder="Pick a fruit" />', { value, options: FRUIT })
    expect(w.get('[data-part="placeholder"]').text()).toBe('Pick a fruit')
    combo(w).element.focus()
    await press(w, 'ArrowDown')
    expect(listbox()).not.toBeNull()
    expect(combo(w).attributes('aria-activedescendant')).toBe(options()[0]!.id)
    await press(w, 'ArrowDown')
    // The disabled option is skipped.
    await press(w, 'ArrowDown')
    expect(combo(w).attributes('aria-activedescendant')).toBe(options()[3]!.id)
    await press(w, 'Enter')
    expect(value.value).toBe('date')
    expect(listbox()).toBeNull()
    // Enter and Space open a closed list; Tab closes an open one without choosing.
    await press(w, 'Enter')
    expect(listbox()).not.toBeNull()
    await press(w, 'ArrowUp')
    await press(w, 'Tab')
    expect(listbox()).toBeNull()
    expect(value.value).toBe('date')
    await press(w, ' ')
    expect(listbox()).not.toBeNull()
  })

  it('Esc closes and keeps value', async () => {
    const value = ref('apple')
    const w = mountWith('<ISelect v-model="value" :options="options" show-search />', { value, options: FRUIT })
    await open(w)
    await type(w, 'ban')
    await press(w, 'ArrowDown')
    await press(w, 'Escape')
    expect(listbox()).toBeNull()
    expect(value.value).toBe('apple')
    // The typed text is gone and the chosen label is back.
    expect(combo(w).element.value).toBe('')
    expect(w.get('[data-part="value"]').text()).toBe('Apple')
    expect(document.activeElement).toBe(combo(w).element)
  })

  it('type-to-search', async () => {
    const value = ref<string | undefined>(undefined)
    const onSearch = vi.fn()
    const w = mountWith('<ISelect v-model="value" :options="options" show-search option-filter-prop="label" @search="onSearch" />', { value, options: FRUIT, onSearch })
    combo(w).element.focus()
    // Typing opens the list and filters it, without regard to case.
    await type(w, 'AN')
    expect(onSearch).toHaveBeenLastCalledWith('AN')
    expect(labels()).toEqual(['Banana'])
    expect(combo(w).attributes('aria-activedescendant')).toBe(options()[0]!.id)
    await press(w, 'Enter')
    expect(value.value).toBe('banana')
    expect(combo(w).element.value).toBe('')

    // Nothing matches: the empty text shows, and it is not an option.
    await type(w, 'zzz')
    expect(options()).toHaveLength(0)
    expect(document.body.querySelector('[data-part="empty"]')!.textContent!.trim()).toBe('No data')

    // A filter function gets the text and the option.
    const custom = mountWith('<ISelect :options="options" show-search :filter-option="(input, option) => option.value.startsWith(input)" />', { options: FRUIT })
    await type(custom, 'da')
    expect(labels()).toEqual(['Date'])
    custom.unmount()

    // Without show-search the field is not editable: a letter jumps to the option that starts with it.
    const plain = mountWith('<ISelect :options="options" />', { options: FRUIT })
    expect(combo(plain).attributes('readonly')).toBeDefined()
    await open(plain)
    await press(plain, 'd')
    expect(combo(plain).attributes('aria-activedescendant')).toBe(options().at(-1)!.id)
  })

  it('typed text moves the active option only when the list changes, with a filter of its own', async () => {
    const w = mountWith('<ISelect v-model="value" :options="options" show-search />', { value: ref('banana'), options: FRUIT })
    const active = () => document.getElementById(combo(w).attributes('aria-activedescendant') ?? '')?.textContent!.trim()
    await open(w)
    expect(active()).toBe('Banana')
    // A space filters nothing: the chosen option stays active.
    await type(w, ' ')
    expect(active()).toBe('Banana')
    await type(w, 'a')
    expect(active()).toBe('Apple')
    await press(w, 'ArrowDown')
    expect(active()).toBe('Banana')
    // Here the list is filtered again, and starts at its first match.
    await type(w, 'a ')
    expect(active()).toBe('Apple')
  })

  it('on a server, a space is no new search', async () => {
    const w = mountWith('<ISelect :options="options" show-search :filter-option="false" />', { options: ref(FRUIT) })
    await open(w)
    await press(w, 'ArrowDown')
    await press(w, 'ArrowDown')
    const before = combo(w).attributes('aria-activedescendant')
    expect(before).toBeTruthy()
    await type(w, ' ')
    expect(combo(w).attributes('aria-activedescendant')).toBe(before)
  })

  it('a reload of the first list after a search leaves it to be chosen from', async () => {
    const [list, busy] = [ref<unknown[]>(FRUIT), ref(false)]
    const w = mountWith('<ISelect :options="list" :loading="busy" show-search :filter-option="false" />', { list, busy })
    await type(w, 'b')
    busy.value = true
    await flushPromises()
    expect(options()[0]!.getAttribute('aria-disabled')).toBe('true')
    list.value = [FRUIT[1]]
    busy.value = false
    await flushPromises()
    await pick(0)
    list.value = FRUIT
    busy.value = true
    await flushPromises()
    await open(w)
    expect(options()[0]!.getAttribute('aria-disabled')).toBeNull()
  })

  it('keeps the label of a value when the page refuses another one', async () => {
    const list = ref<unknown[]>(FRUIT)
    const w = mountWith('<ISelect model-value="apple" :options="list" show-search :filter-option="false" />', { list })
    await open(w)
    await pick(1)
    list.value = [{ label: 'Elderberry', value: 'elder' }]
    await flushPromises()
    expect(w.get('[data-part="value"]').text()).toBe('Apple')
  })

  it('filterOption false defers to search event', async () => {
    const remote = ref([{ label: 'Hà Nội', value: 'hn' }])
    const onSearch = vi.fn((text: string) => {
      remote.value = text === 'sai' ? [{ label: 'Sài Gòn', value: 'sg' }] : []
    })
    const w = mountWith('<ISelect :options="remote" show-search :filter-option="false" :loading="busy" @search="onSearch" />', { remote, onSearch, busy: ref(true) })
    await type(w, 'sai')
    expect(onSearch).toHaveBeenCalledWith('sai')
    // The list is what the page provides, not a local filter of it: "Sài Gòn" does not contain "sai".
    expect(labels()).toEqual(['Sài Gòn'])
    expect(w.find('[data-part="loading"]').exists()).toBe(true)
    expect(combo(w).attributes('aria-busy')).toBe('true')
  })

  it('virtualises long lists', async () => {
    const many = Array.from({ length: 2000 }, (_, i) => ({ label: `Option ${i + 1}`, value: i + 1 }))
    const value = ref(1500)
    const w = mountWith('<ISelect v-model="value" :options="many" show-search option-filter-prop="label" />', { value, many })
    await open(w)
    // Far fewer rows than options are in the document, and the chosen one is among them.
    expect(options().length).toBeLessThanOrEqual(40)
    expect(labels()).toContain('Option 1500')
    expect(listbox()!.getAttribute('aria-setsize') ?? options()[0]!.getAttribute('aria-setsize')).toBe('2000')
    expect(options().find((option) => option.textContent!.trim() === 'Option 1500')!.getAttribute('aria-posinset')).toBe('1500')
    // The scroll height stands for all 2000 rows.
    const box = listbox()!.querySelector<HTMLElement>('[data-part="rows"]')!
    expect(box.style.height).toBe(`${2000 * 32}px`)
    // The rendered rows start where they belong in that height.
    expect(parseFloat(box.style.paddingTop) / 32 + 1).toBe(Number(options()[0]!.getAttribute('aria-posinset')))

    // Filtering 2000 options still leaves a short list, and End reaches the last match.
    await type(w, '199')
    expect(labels()).toEqual(['Option 199', 'Option 1199', ...Array.from({ length: 10 }, (_, i) => `Option ${1990 + i}`)])
    await press(w, 'End')
    await press(w, 'Enter')
    expect(value.value).toBe(1999)
    // 200 options or fewer are rendered whole.
    const few = mountWith('<ISelect :options="many.slice(0, 200)" />', { many })
    await open(few)
    expect(options()).toHaveLength(200)
  })

  it('tags mode: another window in front leaves a half typed tag, and a reset of the form drops it', async () => {
    const value = ref<string[]>([])
    const w = mountWith('<form><ISelect v-model="value" mode="tags" :options="options" /></form>', { value, options: FRUIT })
    combo(w).element.focus()
    await type(w, 'ne')
    // The browser tells the field of a blur, and it is still the active element.
    combo(w).element.dispatchEvent(new FocusEvent('blur'))
    await flushPromises()
    expect([value.value, combo(w).element.value]).toEqual([[], 'ne'])
    w.get('form').element.dispatchEvent(new Event('reset'))
    await new Promise((resolve) => setTimeout(resolve))
    await flushPromises()
    expect(combo(w).element.value).toBe('')
    combo(w).element.blur()
    await flushPromises()
    expect(value.value).toEqual([])
  })

  it('multiple: keeps the list open, shows tags, and Backspace removes the last', async () => {
    const value = ref<string[]>(['apple'])
    const onChange = vi.fn()
    const w = mountWith('<ISelect v-model="value" mode="multiple" :options="options" :max-tag-count="2" @change="onChange" />', { value, options: FRUIT, onChange })
    expect(w.findAll('[data-part="tag"]').map((tag) => tag.text())).toEqual(['Apple'])
    expect(listbox()).toBeNull()
    await open(w)
    expect(listbox()!.getAttribute('aria-multiselectable')).toBe('true')
    await pick(1)
    await pick(3)
    expect(value.value).toEqual(['apple', 'banana', 'date'])
    expect(listbox()).not.toBeNull()
    expect(onChange).toHaveBeenLastCalledWith(['apple', 'banana', 'date'], expect.arrayContaining([expect.objectContaining({ value: 'date' })]))
    // maxTagCount: two tags and a count of the rest.
    expect(w.findAll('[data-part="tag"]').map((tag) => tag.text())).toEqual(['Apple', 'Banana'])
    expect(w.get('[data-part="tag-rest"]').text()).toBe('+ 1')
    // Choosing a chosen option removes it; so does its tag button and Backspace in the empty field.
    await pick(1)
    expect(value.value).toEqual(['apple', 'date'])
    await w.get('[data-part="tag-remove"]').trigger('click')
    expect(value.value).toEqual(['date'])
    await press(w, 'Backspace')
    expect(value.value).toEqual([])
  })

  it('keeps its 120px minimum unless the page sets a width, a minimum or a maximum', () => {
    const root = (cls: string) => mountWith(`<ISelect :options="options" class="${cls}" />`, { options: FRUIT }).get('.i-select').classes()
    expect(root('mt-2')).toContain('min-w-[120px]')
    // The search input adds no width of its own (a native input is about 20 characters wide), so a select sized by
    // its content is as wide as its label or its minimum.
    expect(mountWith('<ISelect :options="options" show-search />', { options: FRUIT }).get('input[role="combobox"]').classes()).toEqual(expect.arrayContaining(['w-0', 'flex-1']))
    // Inside a form item it takes the item's width, however narrow.
    expect(root('mt-2')).toContain('in-[.ant-form-item]:min-w-0')
    expect(root('mt-2')).toEqual(expect.arrayContaining(['in-[.i-form-item]:min-w-0', 'in-[.i-form-item]:w-full']))
    for (const cls of ['w-24', 'min-w-[200px]', 'max-w-28', 'flex-1']) {
      expect(root(cls), cls).not.toContain('min-w-[120px]')
      expect(root(cls), cls).toContain(cls)
    }
  })

  it('tags mode creates on Enter', async () => {
    const value = ref<string[]>(['apple'])
    const w = mountWith(`<ISelect v-model="value" mode="tags" :options="options" :token-separators="[',']" />`, { value, options: FRUIT })
    expect(combo(w).attributes('readonly')).toBeUndefined()
    await type(w, 'kiwi')
    // The typed text is offered as the first option.
    expect(labels()[0]).toBe('kiwi')
    await press(w, 'Enter')
    expect(value.value).toEqual(['apple', 'kiwi'])
    expect(combo(w).element.value).toBe('')
    // The same text twice is one tag; a known label chooses the option's value.
    await type(w, 'kiwi')
    await press(w, 'Enter')
    expect(value.value).toEqual(['apple'])
    // A separator turns what was typed or pasted into tags at once.
    await type(w, 'mango, lime,')
    expect(value.value).toEqual(['apple', 'mango', 'lime'])
    expect(combo(w).element.value).toBe('')
    expect(w.findAll('[data-part="tag"]').map((tag) => tag.text())).toEqual(['Apple', 'mango', 'lime'])
  })

  it('labelInValue returns {value,label}', async () => {
    const value = ref<{ value: string; label: string } | undefined>({ value: 'apple', label: 'Apple' })
    const onChange = vi.fn()
    const w = mountWith('<ISelect v-model="value" label-in-value :options="options" @change="onChange" />', { value, options: FRUIT, onChange })
    expect(w.get('[data-part="value"]').text()).toBe('Apple')
    await open(w)
    await pick(1)
    expect(value.value).toEqual({ value: 'banana', label: 'Banana' })
    expect(onChange.mock.calls[0]![0]).toEqual({ value: 'banana', label: 'Banana' })
    // A value the options do not have still shows its own label.
    value.value = { value: 'zz', label: 'Archived fruit' }
    await nextTick()
    expect(w.get('[data-part="value"]').text()).toBe('Archived fruit')

    const many = ref([{ value: 'date', label: 'Date' }])
    const multi = mountWith('<ISelect v-model="many" mode="multiple" label-in-value :options="options" />', { many, options: FRUIT })
    await open(multi)
    await pick(0)
    expect(many.value).toEqual([{ value: 'date', label: 'Date' }, { value: 'apple', label: 'Apple' }])
  })

  it('reads options from i-select-option and i-select-opt-group children', async () => {
    const value = ref<number | undefined>(2)
    const extra = ref(false)
    const w = mountWith(
      `<ISelect v-model="value" show-search option-filter-prop="label">
        <ISelectOptGroup label="North">
          <ISelectOption :value="1">Hà Nội</ISelectOption>
          <ISelectOption :value="2" label="Hai Phong"><b>Hải Phòng</b></ISelectOption>
        </ISelectOptGroup>
        <ISelectOption :value="3" disabled>Huế</ISelectOption>
        <ISelectOption v-if="extra" :value="4">Cần Thơ</ISelectOption>
      </ISelect>`,
      { value, extra },
    )
    // The chosen option shows its content.
    expect(w.get('[data-part="value"]').html()).toContain('<b>Hải Phòng</b>')
    await open(w)
    expect(labels()).toEqual(['Hà Nội', 'Hải Phòng', 'Huế'])
    expect(document.body.querySelector('[data-part="group"]')!.textContent!.trim()).toBe('North')
    expect(options()[2]!.getAttribute('aria-disabled')).toBe('true')
    // A new child appears in the list, in its place.
    extra.value = true
    await flushPromises()
    expect(labels()).toEqual(['Hà Nội', 'Hải Phòng', 'Huế', 'Cần Thơ'])
    // Without a label prop, the text of the content is what the search reads.
    await type(w, 'can')
    expect(labels()).toEqual([])
    await type(w, 'Cần')
    expect(labels()).toEqual(['Cần Thơ'])
    await press(w, 'Enter')
    expect(value.value).toBe(4)
  })

  it('option groups and fieldNames from data; the option slot draws a row', async () => {
    const data = [
      { title: 'Staff', children: [{ name: 'An', id: 1 }, { name: 'Bình', id: 2, off: true }] },
      { name: 'Guest', id: 9 },
    ]
    const w = mountWith(
      `<ISelect :model-value="1" :options="data" :field-names="{ label: 'name', value: 'id', options: 'children', disabled: 'off', groupLabel: 'title' }">
        <template #option="{ label, value }"><i>{{ value }}</i> {{ label }}</template>
      </ISelect>`,
      { data },
    )
    await open(w)
    expect(labels()).toEqual(['1 An', '2 Bình', '9 Guest'])
    expect(document.body.querySelector('[data-part="group"]')!.textContent!.trim()).toBe('Staff')
    expect(options()[1]!.getAttribute('aria-disabled')).toBe('true')
    expect(w.get('[data-part="value"]').text()).toBe('An')
  })

  it('allowClear empties the value; disabled and loading; the tagRender and notFoundContent slots', async () => {
    const value = ref<string | undefined>('apple')
    const onClear = vi.fn()
    const w = mountWith('<ISelect v-model="value" allow-clear :options="options" @clear="onClear" />', { value, options: FRUIT, onClear })
    const clear = w.get('[data-part="clear"]')
    expect(clear.attributes('tabindex')).toBe('-1')
    await clear.trigger('click')
    // A clear gives undefined.
    expect(value.value).toBeUndefined()
    expect(onClear).toHaveBeenCalledOnce()
    expect(w.find('[data-part="clear"]').exists()).toBe(false)

    const off = mountWith('<ISelect model-value="apple" disabled allow-clear :options="options" />', { options: FRUIT })
    expect(combo(off).attributes('disabled')).toBeDefined()
    expect(off.find('[data-part="clear"]').exists()).toBe(false)
    await open(off)
    expect(listbox()).toBeNull()

    const tags = mountWith(
      `<ISelect :model-value="['apple']" mode="multiple" :options="options"><template #tagRender="{ label, onClose }"><mark @click="onClose">{{ label }}!</mark></template></ISelect>`,
      { options: FRUIT },
    )
    expect(tags.get('mark').text()).toBe('Apple!')
    const empty = mountWith('<ISelect :options="[]"><template #notFoundContent><em>Nothing yet</em></template></ISelect>')
    await open(empty)
    expect(document.body.querySelector('[data-part="empty"] em')!.textContent).toBe('Nothing yet')
    empty.unmount()
    // notFoundContent null: no list at all while there is nothing to choose.
    const silent = mountWith('<ISelect :options="[]" :not-found-content="null" show-search />')
    await open(silent)
    expect(combo(silent).attributes('aria-expanded')).toBe('true')
    expect(listbox()).toBeNull()
  })

  it('reports open and close, and tells the form item about change and blur', async () => {
    const onFieldChange = vi.fn()
    const onFieldBlur = vi.fn()
    const onVisible = vi.fn()
    const value = ref<string | undefined>(undefined)
    const w = mountWith('<ISelect v-model="value" :options="options" @dropdown-visible-change="onVisible" />', { value, options: FRUIT, onVisible }, { formField: () => ({ onFieldChange, onFieldBlur, status: { value: 'error' } }) })
    expect(w.get('[data-part="selector"]').classes()).toContain('inset-ring-danger')
    await open(w)
    expect(onVisible).toHaveBeenLastCalledWith(true)
    await pick(0)
    expect(onVisible).toHaveBeenLastCalledWith(false)
    expect(onFieldChange).toHaveBeenCalledOnce()
    await combo(w).trigger('blur')
    expect(onFieldBlur).toHaveBeenCalledOnce()
    // A click outside closes the list.
    await open(w)
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(listbox()).toBeNull()
  })

  it('has the control heights of its contract and takes a width from the page', () => {
    for (const size of ['xs', 'sm', 'base', 'md', 'lg'] as const) expect(mountWith(`<ISelect size="${size}" :options="[]" />`).get('.i-select').classes(), size).toContain(CONTROL_HEIGHT[size])
    expect(mountWith('<ISelect :options="[]" />').get('.i-select').classes()).toContain('h-(--control-h)')
    // A multiple select grows with its tags: the height is a minimum there.
    expect(mountWith('<ISelect mode="multiple" :options="[]" />').get('.i-select').classes()).toContain('min-h-(--control-h)')
    const wide = mountWith('<ISelect class="w-64" :options="[]" />').get('.i-select').classes()
    expect(wide).toContain('w-64')
  })

  it('select, select-option and select-opt-group match their contracts', () => {
    expectContract(ISelect, 'select')
    expectContract(ISelectOption, 'select-option')
    expectContract(ISelectOptGroup, 'select-opt-group')
  })
})

describe('IAutoComplete', () => {
  const NAMES = [{ value: 'Nguyễn Văn An' }, { value: 'Nguyễn Thị Bình' }, { value: 'Trần Cường' }]

  it('is a text field that suggests: typing filters, choosing fills in the text', async () => {
    const text = ref('')
    const onSelect = vi.fn()
    const w = mountWith('<IAutoComplete v-model="text" :options="names" placeholder="Name" @select="onSelect" />', { text, names: NAMES, onSelect })
    const input = w.get<HTMLInputElement>('input[role="combobox"]')
    expect(input.attributes('placeholder')).toBe('Name')
    expect(input.attributes('aria-autocomplete')).toBe('list')
    // Any text is a value: nothing has to be chosen.
    await input.setValue('ngu')
    await flushPromises()
    expect(text.value).toBe('ngu')
    expect(labels()).toEqual(['Nguyễn Văn An', 'Nguyễn Thị Bình'])
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(text.value).toBe('Nguyễn Thị Bình')
    expect(onSelect).toHaveBeenCalledWith('Nguyễn Thị Bình', expect.objectContaining({ value: 'Nguyễn Thị Bình' }))
    expect(listbox()).toBeNull()
    // No suggestion matches: no list, and the text stays.
    await input.setValue('xyz')
    await flushPromises()
    expect(listbox()).toBeNull()
    expect(text.value).toBe('xyz')
  })

  it('Esc closes the list and keeps the text; allowClear empties it; filterOption false shows the options as given', async () => {
    const text = ref('tr')
    const w = mountWith('<IAutoComplete v-model="text" allow-clear :options="names" />', { text, names: NAMES })
    const input = w.get<HTMLInputElement>('input')
    await input.trigger('focus')
    await input.setValue('tr')
    await flushPromises()
    expect(labels()).toEqual(['Trần Cường'])
    await input.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(listbox()).toBeNull()
    expect(text.value).toBe('tr')
    await w.get('[data-part="clear"]').trigger('click')
    expect(text.value).toBe('')
    w.unmount()

    const remote = mountWith('<IAutoComplete model-value="zz" :filter-option="false" :options="names" />', { names: NAMES })
    await remote.get('input').setValue('zzz')
    await flushPromises()
    expect(labels()).toHaveLength(3)
  })

  it('auto-complete matches its contract', () => {
    expectContract(IAutoComplete, 'auto-complete')
    expect(h).toBeTypeOf('function')
  })

  it('Enter that chooses is used up; with no suggestion active or a closed list it is left to the form', async () => {
    const enter = (w: W) => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      combo(w).element.dispatchEvent(event)
      return event.defaultPrevented
    }
    const w = mountWith('<IAutoComplete model-value="" :options="names" />', { names: NAMES })
    expect(enter(w)).toBe(false)
    await w.get('input').trigger('focus')
    expect(enter(w)).toBe(false)
    await press(w, 'ArrowDown')
    expect(enter(w)).toBe(true)
    w.unmount()

    const select = mountWith('<ISelect :options="options" />', { options: FRUIT })
    await press(select, 'ArrowDown')
    expect(enter(select)).toBe(true)
  })
})

describe('ISelect: values, late options and assistive technology', () => {
  it('an option with an empty value can be chosen; without one an empty text means nothing chosen', async () => {
    const options = [{ label: 'All', value: '' }, { label: 'Open', value: 'open' }]
    const w = mountWith('<ISelect model-value="" placeholder="Pick" :options="options" />', { options })
    expect(w.get('[data-part="value"]').text()).toBe('All')
    expect(mountWith('<ISelect model-value="" placeholder="Pick" :options="options" />', { options: FRUIT }).get('[data-part="placeholder"]').text()).toBe('Pick')
    expect(mountWith('<ISelect :model-value="null" placeholder="Pick" :options="options" />', { options }).get('[data-part="placeholder"]').text()).toBe('Pick')
  })

  it('describes the combobox by its chosen labels, next to the description of the page', async () => {
    const value = ref<string[]>(['apple', 'date'])
    const w = mountWith('<ISelect v-model="value" mode="multiple" :options="options" aria-describedby="hint" />', { value, options: FRUIT })
    const ids = combo(w).attributes('aria-describedby')!.split(' ')
    expect(ids[0]).toBe('hint')
    expect(document.getElementById(ids[1]!)!.textContent).toBe('Apple, Date')
    value.value = []
    await nextTick()
    expect(document.getElementById(ids[1]!)!.textContent).toBe('')
  })

  it('Backspace and Delete clear a closed single select with allowClear only', async () => {
    for (const key of ['Backspace', 'Delete']) {
      const value = ref<string | undefined>('apple')
      const onClear = vi.fn()
      const w = mountWith('<ISelect v-model="value" allow-clear :options="options" @clear="onClear" />', { value, options: FRUIT, onClear })
      await press(w, key)
      expect(value.value).toBeUndefined()
      expect(onClear).toHaveBeenCalledOnce()
    }
    const kept = ref('apple')
    await press(mountWith('<ISelect v-model="value" :options="options" />', { value: kept, options: FRUIT }), 'Delete')
    expect(kept.value).toBe('apple')
  })

  it('places a list that is drawn only when the options arrive', async () => {
    const options = ref<unknown[]>([])
    const w = mountWith('<ISelect show-search :filter-option="false" :not-found-content="null" :options="options" />', { options })
    await open(w)
    await type(w, 'an')
    expect(listbox()).toBeNull()
    options.value = FRUIT
    await flushPromises()
    expect(listbox()!.dataset.placement).toBe('bottom-start')
  })

  it('keeps the active option when the page passes a new array, and starts again when the text changes', async () => {
    const value = ref<string[]>([])
    const list = ref(FRUIT)
    const w = mountWith('<ISelect v-model="value" mode="multiple" show-search option-filter-prop="label" :options="list.map((o) => ({ ...o }))" />', { value, list })
    await open(w)
    for (let i = 0; i < 3; i++) await press(w, 'ArrowDown')
    const active = () => document.getElementById(combo(w).attributes('aria-activedescendant') ?? '')?.textContent?.trim()
    expect(active()).toBe('Date')
    await press(w, 'Enter')
    expect(value.value).toEqual(['date'])
    expect(active()).toBe('Date')
    // It follows the option, not the place in the list.
    list.value = [{ label: 'Fig', value: 'fig' }, ...FRUIT]
    await flushPromises()
    expect(active()).toBe('Date')
    await type(w, 'a')
    expect(active()).toBe('Apple')
  })

  it('in a form: every text control is described by the message of its item, and a disabled form closes the select', async () => {
    const w = mount(
      {
        components: { IAutoComplete, IForm, IFormItem, IInput, IInputNumber, ISelect, ITextarea },
        setup: () => ({ options: FRUIT }),
        template: `<IForm disabled>
          <IFormItem help="Not good"><ISelect model-value="apple" allow-clear :options="options" /></IFormItem>
          <IFormItem help="Not good"><IAutoComplete /></IFormItem>
          <IFormItem help="Not good"><IInput /></IFormItem>
          <IFormItem help="Not good"><IInputNumber /></IFormItem>
          <IFormItem help="Not good"><ITextarea /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body, global: { plugins: [IspaElement] } },
    )
    wrappers.push(w)
    const text = (ids?: string) => ids?.split(' ').map((id) => document.getElementById(id)?.textContent?.trim()).join(' ')
    expect(w.findAll('input, textarea').map((el) => text(el.attributes('aria-describedby')))).toEqual(['Apple Not good', 'Not good', 'Not good', 'Not good', 'Not good'])
    await w.get('[data-part="selector"]').trigger('mousedown')
    await flushPromises()
    expect(listbox()).toBeNull()
    expect(w.find('[data-part="clear"]').exists()).toBe(false)
  })
})
