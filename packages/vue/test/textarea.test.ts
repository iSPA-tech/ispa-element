import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { IspaElement, ITextarea } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountArea(props: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const w = mount(ITextarea, { props, attrs, attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
const area = (w: ReturnType<typeof mountArea>) => w.get<HTMLTextAreaElement>('textarea')

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('ITextarea', () => {
  it('holds the value with v-model and passes rows, placeholder and maxlength', async () => {
    const value = ref('first')
    const w = mount({ components: { ITextarea }, setup: () => ({ value }), template: '<ITextarea v-model="value" :rows="4" placeholder="Note" :maxlength="200" />' })
    wrappers.push(w)
    const el = w.get<HTMLTextAreaElement>('textarea')
    expect(el.element.value).toBe('first')
    expect(el.attributes()).toMatchObject({ rows: '4', placeholder: 'Note', maxlength: '200' })
    await el.setValue('second')
    expect(value.value).toBe('second')
  })

  it('notifies the form item on change and blur', async () => {
    const onFieldChange = vi.fn()
    const onFieldBlur = vi.fn()
    const w = mountArea({ modelValue: '' }, { formField: () => ({ onFieldChange, onFieldBlur, status: { value: 'error' } }) })
    await area(w).setValue('a')
    expect(onFieldChange).toHaveBeenCalledOnce()
    await area(w).trigger('blur')
    expect(onFieldBlur).toHaveBeenCalledOnce()
    expect(w.get('[data-part="field"]').classes()).toContain('inset-ring-danger')
    expect(area(w).attributes('aria-invalid')).toBe('true')
  })

  it('autoSize fits the height to the text between the row bounds', async () => {
    // jsdom has no layout: the text height is given, with a 22px line and 5px padding top and bottom.
    let content = 120
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(() => content)
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({ lineHeight: '22px', paddingTop: '5px', paddingBottom: '5px' }) as CSSStyleDeclaration)

    const w = mountArea({ modelValue: 'text', autoSize: { minRows: 2, maxRows: 6 } })
    await nextTick()
    expect(area(w).element.style.height).toBe('120px')
    expect(area(w).element.style.overflowY).toBe('hidden')
    expect(area(w).classes()).toContain('resize-none')

    // More text than six rows: capped at 6 x 22 + 10, and it scrolls.
    content = 400
    await area(w).setValue('much longer text')
    await nextTick()
    expect(area(w).element.style.height).toBe('142px')
    expect(area(w).element.style.overflowY).toBe('auto')

    // Less than two rows: held at 2 x 22 + 10.
    content = 20
    await area(w).setValue('x')
    await nextTick()
    expect(area(w).element.style.height).toBe('54px')

    // Without autoSize the height is the rows, and the person may drag it.
    const fixed = mountArea({ modelValue: 'text', rows: 3 })
    expect(area(fixed).element.style.height).toBe('')
    expect(area(fixed).classes()).toContain('resize-y')
  })

  it('showCount counts graphemes', () => {
    expect(mountArea({ modelValue: 'Tiếng Việt \u{1F1FB}\u{1F1F3}', showCount: true, maxlength: 50 }).get('[data-part="count"]').text()).toBe('12 / 50')
    expect(mountArea({ modelValue: 'abc' }).find('[data-part="count"]').exists()).toBe(false)
  })

  it('reports Enter, and sends class to the root and other attributes to the textarea', async () => {
    const w = mountArea({ modelValue: '' }, {}, { class: 'w-80', spellcheck: 'false', 'data-testid': 'note' })
    expect(w.classes()).toContain('w-80')
    expect(area(w).attributes()).toMatchObject({ spellcheck: 'false', 'data-testid': 'note' })
    await area(w).trigger('keydown', { key: 'Enter' })
    expect(w.emitted('pressEnter')).toHaveLength(1)
    await w.setProps({ disabled: true })
    expect(area(w).attributes('disabled')).toBeDefined()
  })

  it('one row is as tall as a base control: 22px line plus 5px padding top and bottom', () => {
    const classes = area(mountArea({ rows: 1 })).classes()
    expect(classes).toEqual(expect.arrayContaining(['leading-[22px]', 'py-[5px]']))
  })

  it('textarea matches its contract', () => {
    expectContract(ITextarea, 'textarea')
  })

  it('autoSize keeps the height when a key press does not change it, and leaves a dragged height alone without it', async () => {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(76)
    const w = mountArea({ modelValue: 'text', autoSize: true })
    await nextTick()
    expect(area(w).element.style.height).toBe('76px')
    await area(w).setValue('texts')
    await nextTick()
    expect(area(w).element.style.height).toBe('76px')
    await w.setProps({ autoSize: false })
    await nextTick()
    expect(area(w).element.style.height).toBe('')
    area(w).element.style.height = '200px'
    await area(w).setValue('more')
    await nextTick()
    expect(area(w).element.style.height).toBe('200px')
  })

  it('a render in the middle of a composition keeps the text being composed', async () => {
    const w = mountArea({ modelValue: 'ab' })
    await area(w).trigger('compositionstart')
    await area(w).setValue('abxi')
    await w.setProps({ placeholder: 'Note' })
    expect(area(w).element.value).toBe('abxi')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})
