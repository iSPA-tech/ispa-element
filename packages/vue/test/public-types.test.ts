import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { FormRule as CoreFormRule, NamePath as CoreNamePath, Placement as CorePlacement, SortOrder as CoreSortOrder } from '@ispa-tech/element-core'
import {
  IForm, IFormItem, IInput, IMenu, IMenuItem, IPopover, IRadioGroup, ISelect, ITable, IUpload,
  type ChoiceOption, type FormRule, type MenuClick, type NamePath, type Placement, type RowSelection, type SelectValue, type SortOrder, type TableColumn, type UploadFile,
} from '../src'

// `vue-tsc` checks this file (`pnpm lint`): an export that goes missing, or a copy that drifts from its source, fails there.
describe('public types', () => {
  it('gives the types of the core, not copies', () => {
    expectTypeOf<FormRule>().toEqualTypeOf<CoreFormRule>()
    expectTypeOf<NamePath>().toEqualTypeOf<CoreNamePath>()
    expectTypeOf<Placement>().toEqualTypeOf<CorePlacement>()
    expectTypeOf<SortOrder>().toEqualTypeOf<CoreSortOrder>()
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

  it('what a page keeps for a component can be written on its own', async () => {
    const order: SortOrder = 'descend'
    const picked: (string | number)[] = []
    const rowSelection: RowSelection = { selectedRowKeys: [1], onChange: (keys) => void picked.push(...keys) }
    const columns: TableColumn[] = [{ title: 'Price', dataIndex: 'price', sorter: true, sortOrder: order }]
    const table = mount(ITable, { props: { columns, rowSelection, dataSource: [{ key: 1, price: 5 }, { key: 2, price: 7 }] } })
    expect(table.get('th[aria-sort]').attributes('aria-sort')).toBe('descending')
    await table.findAll('tbody input[type=checkbox]')[1]!.setValue(true)
    expect(picked).toEqual([1, 2])
    table.unmount()

    const options: ChoiceOption[] = ['Small', { value: 'l', label: 'Large' }]
    const group = mount(IRadioGroup, { props: { options, modelValue: 'l' } })
    expect(group.text()).toContain('Large')
    group.unmount()

    const value: SelectValue = 'l'
    const select = mount(ISelect, { props: { modelValue: value, options: [{ value: 'l', label: 'Large' }] } })
    expect(select.text()).toContain('Large')
    select.unmount()

    const files: UploadFile[] = [{ uid: '1', name: 'plan.pdf', status: 'done' }]
    const upload = mount(IUpload, { props: { fileList: files } })
    expect(upload.text()).toContain('plan.pdf')
    upload.unmount()

    const placement: Placement = 'bottomLeft'
    mount(IPopover, { props: { placement, content: 'More' }, slots: { default: () => h('button', 'Open') } }).unmount()
  })
})
