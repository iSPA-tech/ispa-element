import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { describe, expect, it } from 'vitest'
import IForm from '../src/components/i-form.vue'
import IFormItem from '../src/components/i-form-item.vue'
import IInput from '../src/components/i-input.vue'

const page = (template: string) =>
  mount({ components: { IForm, IFormItem, IInput }, setup: () => ({ a: reactive({ email: '' }), b: reactive({ email: '' }), show: reactive({ first: true }) }), template }, { attachTo: document.body })

describe('field ids of two forms on one page', () => {
  it('the first item keeps the plain id and a second form with the same field gets its own', async () => {
    const w = page(`<div>
      <i-form :model="a"><i-form-item label="Email" name="email"><i-input v-model="a.email" /></i-form-item></i-form>
      <i-form :model="b"><i-form-item label="Email" name="email"><i-input v-model="b.email" /></i-form-item></i-form>
    </div>`)
    await nextTick()
    const [first, second] = w.findAll('input')
    const [firstLabel, secondLabel] = w.findAll('label')
    expect(first!.attributes('id')).toBe('form_item_email')
    expect(second!.attributes('id')).not.toBe('form_item_email')
    expect(second!.attributes('id')).toMatch(/^form_item_email_/)
    expect(firstLabel!.attributes('for')).toBe(first!.attributes('id'))
    expect(secondLabel!.attributes('for')).toBe(second!.attributes('id'))
    expect(document.querySelectorAll('#form_item_email')).toHaveLength(1)
    w.unmount()
  })

  it('a form name keeps both ids plain, and a lone form gets the plain id again after another one is gone', async () => {
    const named = page(`<div>
      <i-form :model="a" name="filter"><i-form-item label="Email" name="email"><i-input v-model="a.email" /></i-form-item></i-form>
      <i-form :model="b" name="edit"><i-form-item label="Email" name="email"><i-input v-model="b.email" /></i-form-item></i-form>
    </div>`)
    await nextTick()
    expect(named.findAll('input').map((input) => input.attributes('id'))).toEqual(['filter_email', 'edit_email'])
    named.unmount()

    const alone = page(`<i-form :model="a"><i-form-item label="Email" name="email"><i-input v-model="a.email" /></i-form-item></i-form>`)
    await nextTick()
    expect(alone.get('input').attributes('id')).toBe('form_item_email')
    alone.unmount()
  })
})
