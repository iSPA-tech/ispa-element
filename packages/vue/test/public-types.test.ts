import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { FormRule as CoreFormRule, NamePath as CoreNamePath } from '@ispa-tech/element-core'
import { IForm, IFormItem, IInput, IMenu, IMenuItem, ITable, type FormRule, type MenuClick, type NamePath, type TableColumn } from '../src'

// `vue-tsc` checks this file (`pnpm lint`): an export that goes missing, or a copy that drifts from its source, fails there.
describe('public types', () => {
  it('gives the types of the core, not copies', () => {
    expectTypeOf<FormRule>().toEqualTypeOf<CoreFormRule>()
    expectTypeOf<NamePath>().toEqualTypeOf<CoreNamePath>()
  })

  it('a rule object written on its own fits the form', async () => {
    // Without the annotation `type` widens to `string`, which the prop refuses.
    const rules: Record<string, FormRule[]> = {
      amount: [{ type: 'number', validator: (_rule, value) => (typeof value === 'number' && value > 0) || new Error('Above zero') }],
    }
    const names: NamePath[] = ['amount', ['address', 'city']]
    const form = mount(IForm, { props: { model: { amount: 0 }, rules }, slots: { default: () => h(IFormItem, { name: 'amount', label: 'Amount' }, () => h(IInput)) } })
    const failure = await (form.vm as unknown as { validate: (names?: NamePath[]) => Promise<unknown> }).validate(names).catch((info: unknown) => info)
    expect(failure).toMatchObject({ errorFields: [{ name: ['amount'], errors: ['Above zero'] }], outOfDate: false })
    form.unmount()
  })

  it('a validator value is unknown', () => {
    expectTypeOf<Parameters<NonNullable<FormRule['validator']>>[1]>().toBeUnknown()
    // @ts-expect-error A parameter of a narrower type is not accepted: the form does not know what the model holds.
    const rule: FormRule = { validator: (_rule, value: string) => value.length > 0 }
    expect(rule.validator).toBeTypeOf('function')
  })

  it('columns and a menu handler can be written on their own', async () => {
    const columns: TableColumn[] = [{ title: 'Price', dataIndex: 'price', align: 'right', sorter: true }]
    const table = mount(ITable, { props: { columns, dataSource: [{ key: 1, price: 5 }] } })
    expect(table.text()).toContain('Price')
    table.unmount()

    const opened: string[] = []
    const open = ({ key }: MenuClick) => void opened.push(key)
    const menu = mount(IMenu, { props: { onClick: open }, slots: { default: () => h(IMenuItem, { key: 'edit' }, () => 'Edit') } })
    await menu.find('[role=menuitem]').trigger('click')
    expect(opened).toEqual(['edit'])
    menu.unmount()
  })
})
