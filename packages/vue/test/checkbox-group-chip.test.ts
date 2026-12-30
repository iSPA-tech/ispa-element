import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { ICheckbox, ICheckboxGroup, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown>, plugin: Record<string, unknown> = {}) {
  const w = mount({ components: { ICheckbox, ICheckboxGroup }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
const TOPICS = ['news', 'tips', 'offers', 'events']

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('ICheckboxGroup chip look', () => {
  it('draws each option as a pill around a native checkbox that stays in the page', async () => {
    const chosen = ref<string[]>(['tips'])
    const w = mountWith('<ICheckboxGroup v-model="chosen" look="chip" :options="topics" aria-label="Topics" />', { chosen, topics: TOPICS })
    const chips = w.findAll('label[data-part="chip"]')
    expect(chips).toHaveLength(4)
    const boxes = w.findAll<HTMLInputElement>('input[type="checkbox"]')
    expect(boxes.map((box) => box.element.checked)).toEqual([false, true, false, false])
    // Hidden from the eye only: not display:none, not `hidden`, so it keeps its place in the tab order.
    expect(boxes[0]!.classes()).toContain('sr-only')
    expect(chips[1]!.find('[data-part="tick"]').exists()).toBe(true)
    await boxes[0]!.setValue(true)
    expect(chosen.value).toEqual(['tips', 'news'])
    expect(w.get('[role="group"]').attributes('data-look')).toBe('chip')
  })

  it('the default look draws no chips and no max text', () => {
    const w = mountWith('<ICheckboxGroup :model-value="[]" :options="topics" />', { topics: TOPICS })
    expect(w.find('[data-part="chip"]').exists()).toBe(false)
    expect(w.find('[data-part="max"]').exists()).toBe(false)
  })

  it('max disables the unchecked boxes once reached and says why in a polite live text', async () => {
    const chosen = ref<string[]>(['news'])
    const w = mountWith('<ICheckboxGroup v-model="chosen" look="chip" :max="2" :options="topics" />', { chosen, topics: TOPICS })
    const text = w.get('[data-part="max"]')
    expect(text.attributes('aria-live')).toBe('polite')
    // The row exists before it speaks.
    expect(text.text()).toBe('')
    const boxes = () => w.findAll<HTMLInputElement>('input')
    expect(boxes().some((box) => box.element.disabled)).toBe(false)
    await boxes()[1]!.setValue(true)
    expect(boxes().map((box) => box.element.disabled)).toEqual([false, false, true, true])
    expect(text.text()).toBe('You can choose up to 2')
    // Unchecking one frees the others and clears the text.
    await boxes()[0]!.setValue(false)
    expect(boxes().some((box) => box.element.disabled)).toBe(false)
    expect(text.text()).toBe('')
  })

  it('max works with the default look, uses the translated string and 0 means no limit', () => {
    const t = (key: string, fallback: string) => (key === 'ispa.checkbox-group.max' ? 'Chọn tối đa {max}' : fallback)
    const w = mountWith('<ICheckboxGroup :model-value="[\'news\']" :max="1" :options="topics" />', { topics: TOPICS }, { t })
    expect(w.get('[data-part="max"]').text()).toBe('Chọn tối đa 1')
    expect(w.findAll<HTMLInputElement>('input').map((box) => box.element.disabled)).toEqual([false, true, true, true])
    const open = mountWith('<ICheckboxGroup :model-value="[\'news\', \'tips\']" :max="0" :options="topics" />', { topics: TOPICS })
    expect(open.findAll<HTMLInputElement>('input').some((box) => box.element.disabled)).toBe(false)
  })

  it('a box the page disabled stays disabled when the limit is free', () => {
    const w = mountWith('<ICheckboxGroup :model-value="[]" look="chip" :max="3" :options="[{ label: \'A\', value: \'a\', disabled: true }, \'b\']" />', {})
    expect(w.findAll<HTMLInputElement>('input').map((box) => box.element.disabled)).toEqual([true, false])
  })

  it('null, as an API gives for an empty list, is no choice: a click gives a list', async () => {
    const chosen = ref<string[] | null>(null)
    const w = mountWith('<ICheckboxGroup v-model="chosen" :max="2" :options="topics" />', { chosen, topics: ['a', 'b'] })
    expect(w.findAll<HTMLInputElement>('input').map((box) => box.element.checked)).toEqual([false, false])
    await w.findAll('input')[1]!.setValue(true)
    expect(chosen.value).toEqual(['b'])
  })

  it('matches its contract', () => {
    expectContract(ICheckboxGroup, 'checkbox-group')
  })
})
