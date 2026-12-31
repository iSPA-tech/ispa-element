import { FIELD_DISABLED, selectRecipe } from '@ispa-tech/element-core'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef, StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  IButton, ICheckbox, ICheckboxGroup, IChipGroup, IDatePicker, IFormItem, IInput, IInputNumber, IModal, IPagination, IRadioGroup, IRangePicker, IRate, ISegmented, ISelect,
  ISlider, ISwitch, ITable, ITabs, ITextarea, ITimePicker, ITimeRangePicker,
} from '../src'

HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }

let errors: unknown[][] = []
const spy = () => vi.spyOn(console, 'error').mockImplementation((...args) => void errors.push(args))
spy()
afterEach(() => {
  cleanup()
  // No act() warnings, and no warnings of React.
  expect(errors).toEqual([])
  errors = []
  vi.restoreAllMocks()
  spy()
})

const FRUIT = [{ value: 'apple', label: 'Apple' }, { value: 'pear', label: 'Pear' }]
const formData = () => [...new FormData(document.querySelector('form')!)]

describe('IButton', () => {
  it('is a button that does not submit, and a link with href', () => {
    render(<><IButton>Save</IButton><IButton href="/a">Go</IButton></>)
    expect(screen.getByRole('button').getAttribute('type')).toBe('button')
    expect(screen.getByRole('link').getAttribute('href')).toBe('/a')
  })

  it('ignores presses while busy and stays focusable', () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn((e: { preventDefault(): void }) => e.preventDefault())
    render(<form onSubmit={onSubmit}><IButton type="submit" loading onClick={onClick}>Save</IButton></form>)
    const button = screen.getByRole('button') as HTMLButtonElement
    fireEvent.click(button)
    expect([onClick.mock.calls.length, onSubmit.mock.calls.length, button.disabled]).toEqual([0, 0, false])
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })
})

describe('the native controls', () => {
  it('give their values to a form uncontrolled, with the native ref and onChange', () => {
    const ref = createRef<HTMLInputElement>()
    const onChange = vi.fn()
    render(
      <StrictMode>
        <form>
          <IInput ref={ref} name="title" defaultValue="Draft" onChange={(e) => onChange(e.target.value)} />
          <ITextarea name="body" defaultValue="Text" autoSize />
          <ICheckbox name="agree">Agree</ICheckbox>
          <ICheckboxGroup name="fruit" options={FRUIT} defaultValue={['pear']} />
          <IRadioGroup name="one" options={FRUIT} defaultValue="apple" />
          <ISelect name="pick" options={FRUIT} defaultValue="pear" aria-label="Pick" />
        </form>
      </StrictMode>,
    )
    fireEvent.change(ref.current!, { target: { value: 'Final' } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Agree' }))
    expect(onChange).toHaveBeenCalledWith('Final')
    expect(formData()).toEqual([['title', 'Final'], ['body', 'Text'], ['agree', 'on'], ['fruit', 'pear'], ['one', 'apple'], ['pick', 'pear']])
  })

  it('clears an uncontrolled input through onChange', () => {
    const onChange = vi.fn()
    render(<IInput aria-label="Name" defaultValue="abc" allowClear onChange={(e) => onChange(e.target.value)} />)
    fireEvent.click(screen.getByRole('button', { name: /clear/i }))
    expect(onChange).toHaveBeenLastCalledWith('')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
  })

  it('shows the password, counts and answers Enter', () => {
    const onPressEnter = vi.fn()
    render(<IInput aria-label="Secret" type="password" showCount maxLength={9} defaultValue="abc" onPressEnter={onPressEnter} />)
    const input = screen.getByLabelText('Secret') as HTMLInputElement
    fireEvent.click(screen.getByRole('button'))
    expect(input.type).toBe('text')
    expect(document.body.textContent).toContain('3 / 9')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onPressEnter).toHaveBeenCalledTimes(1)
  })

  it('reports the groups by value', () => {
    const boxes = vi.fn()
    const radios = vi.fn()
    render(
      <>
        <ICheckboxGroup options={FRUIT} defaultValue={['pear']} onChange={boxes} />
        <IRadioGroup options={[{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]} onChange={radios} />
        <ICheckbox indeterminate>Some</ICheckbox>
      </>,
    )
    fireEvent.click(screen.getByRole('checkbox', { name: 'Apple' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Two' }))
    expect(boxes).toHaveBeenCalledWith(['pear', 'apple'])
    expect(radios).toHaveBeenCalledWith(2)
    expect((screen.getByRole('checkbox', { name: 'Some' }) as HTMLInputElement).indeterminate).toBe(true)
  })
})

describe('ISelect with a search on a server', () => {
  const field = () => screen.getByRole('combobox')
  const type = (text: string) => fireEvent.change(field(), { target: { value: text } })
  const active = () => document.getElementById(field().getAttribute('aria-activedescendant') ?? '')?.textContent ?? null
  const old = () => screen.getAllByRole('option', { hidden: true }).map((option) => option.getAttribute('aria-disabled') === 'true')

  it('offers the first option when the page has the answer for the new text at once', () => {
    const Page = () => {
      const [text, setText] = useState('')
      return <ISelect aria-label="Fruit" showSearch filterOption={false} options={FRUIT} optionsFor={text} onSearch={setText} />
    }
    render(<StrictMode><Page /></StrictMode>)
    type('p')
    expect(active()).toBe('Apple')
    type('pp')
    expect(active()).toBe('Apple')
  })

  it('takes a space for no new search', () => {
    render(<ISelect aria-label="Fruit" showSearch filterOption={false} options={FRUIT} />)
    fireEvent.mouseDown(field())
    fireEvent.keyDown(field(), { key: 'ArrowDown' })
    expect(active()).toBe('Pear')
    type(' ')
    expect(active()).toBe('Pear')
  })

  it('leaves the first list to be chosen from when it is loaded again after a search', () => {
    const page = (options: typeof FRUIT, loading = false) => <ISelect aria-label="Fruit" showSearch filterOption={false} options={options} loading={loading} />
    const { rerender } = render(page(FRUIT))
    type('p')
    rerender(page(FRUIT, true))
    expect(old()).toEqual([true, true])
    rerender(page([FRUIT[1]!]))
    fireEvent.click(screen.getByRole('option', { hidden: true }))
    rerender(page(FRUIT, true))
    fireEvent.mouseDown(field())
    expect(old()).toEqual([false, false])
  })

  it('gives a filter of the page the text without its spaces, and the option as it was given', () => {
    const filter = vi.fn(() => true)
    render(<ISelect aria-label="Fruit" showSearch filterOption={filter} options={[{ label: 'Red', options: [FRUIT[0]!] }]} />)
    type(' ap ')
    expect(filter).toHaveBeenLastCalledWith('ap', FRUIT[0])
  })
})

describe('ISelect', () => {
  // The look comes from the style sheet: each rule of the recipe for a disabled field is asked whether it reaches this field.
  it.each([{}, { multiple: true as const, defaultValue: ['apple'] }, { showSearch: true }])('looks disabled as the Vue select does (%o)', (props) => {
    const look = (disabled: boolean) => {
      cleanup()
      const { container } = render(<ISelect {...(props as object)} aria-label="Fruit" options={FRUIT} disabled={disabled} />)
      expect((screen.getByRole('combobox') as HTMLInputElement).disabled).toBe(disabled)
      const field = container.querySelector('[data-part="field"]')!
      // The faint text is not the input itself, so the box says that it is off.
      expect(field.getAttribute('aria-disabled')).toBe(disabled ? 'true' : null)
      return selectRecipe.states!.filter((state) => state.part === 'field' && field.matches(state.selector)).flatMap((state) => state.styles['']!.split(' '))
    }
    expect(look(true)).toEqual(expect.arrayContaining(FIELD_DISABLED.split(' ').filter((name) => !name.startsWith('hover:'))))
    expect(look(false)).toEqual([])
  })

  it('chooses with the keys and keeps Escape to itself while open', () => {
    const onChange = vi.fn()
    const outside = vi.fn()
    render(<div onKeyDown={outside}><ISelect aria-label="Fruit" options={FRUIT} onChange={onChange} /></div>)
    const box = screen.getByRole('combobox')
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    expect(box.getAttribute('aria-expanded')).toBe('true')
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('pear', FRUIT[1])
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    outside.mockClear()
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(box.getAttribute('aria-expanded')).toBe('false')
    expect(outside).not.toHaveBeenCalled()
  })

  it('is empty after Clear when the page keeps the value and stores the undefined it is given', () => {
    function Fruit() {
      const [fruit, setFruit] = useState<string>()
      return <ISelect aria-label="Fruit" options={FRUIT} allowClear value={fruit} onChange={setFruit} placeholder="Choose" />
    }
    render(<Fruit />)
    const box = screen.getByRole('combobox')
    const field = box.closest('[data-part="field"]')!
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(field.textContent).toContain('Apple')
    fireEvent.keyDown(box, { key: 'Backspace' })
    expect(field.textContent).not.toContain('Apple')
    expect(field.textContent).toContain('Choose')
  })

  it('writes one hidden input for each chosen value', () => {
    render(<form><ISelect multiple name="fruit" aria-label="Fruit" options={FRUIT} defaultValue={['apple', 'pear']} /></form>)
    expect(formData()).toEqual([['fruit', 'apple'], ['fruit', 'pear']])
  })
})

describe('IFormItem', () => {
  it('names and describes the control inside, without the page writing ids', () => {
    render(<IFormItem label="Email" required error="Not an address"><IInput /></IFormItem>)
    const input = screen.getByRole('textbox', { name: /Email/ })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-required')).toBe('true')
    expect(document.getElementById(input.getAttribute('aria-describedby')!)!.textContent).toBe('Not an address')
  })

  it('names a group with its label', () => {
    render(<IFormItem label="Fruit" help="Any of them"><ICheckboxGroup options={FRUIT} /></IFormItem>)
    expect(screen.getByRole('group', { name: 'Fruit' })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Apple' }).getAttribute('aria-describedby')).toBeNull()
    expect(document.querySelector('label[for]:not(:has(input))')).toBeNull()
  })

  // Contract form-item.md: ARIA allows `aria-required` on `radiogroup`, not on `group`.
  it('marks a required radio group, and neither a checkbox group, a chip group nor their boxes', () => {
    render(
      <>
        <IFormItem label="One" required><IRadioGroup options={FRUIT} /></IFormItem>
        <IFormItem label="Many" required><ICheckboxGroup options={FRUIT} /></IFormItem>
        <IFormItem label="Chip" required><IChipGroup label="Chip" options={FRUIT} /></IFormItem>
        <IFormItem label="Chips" required><IChipGroup label="Chips" multiple options={FRUIT} /></IFormItem>
      </>,
    )
    expect([...document.querySelectorAll('[aria-required]')].map((el) => el.getAttribute('role'))).toEqual(['radiogroup'])
    expect(document.querySelectorAll('[data-part="required"]')).toHaveLength(4)
  })

  const text = (ids: string | null) => (ids ?? '').split(' ').map((id) => document.getElementById(id)?.textContent).join(' ')
  const own = { 'aria-describedby': 'hint' }
  const CONTROLS = [
    ['date picker', <IDatePicker {...own} />, 'combobox'],
    ['time picker', <ITimePicker {...own} />, 'combobox'],
    ['range picker', <IRangePicker {...own} />, 'combobox'],
    ['time range picker', <ITimeRangePicker {...own} />, 'combobox'],
    ['input number', <IInputNumber {...own} />, 'spinbutton'],
    ['slider', <ISlider {...own} />, 'slider'],
    ['rate', <IRate {...own} />, 'slider'],
    ['switch', <ISwitch textOn="On" textOff="Off" {...own} />, 'switch'],
    ['chip group', <IChipGroup label="Topics" options={FRUIT} {...own} />, 'group'],
    ['segmented', <ISegmented options={FRUIT} {...own} />, 'radiogroup'],
  ] as const

  it.each(CONTROLS)('%s keeps the description of the page and adds the message of its item', (_, control, role) => {
    render(<><IFormItem label="Field" error="Not good">{control}</IFormItem><p id="hint">Short</p></>)
    const [first, second] = screen.getAllByRole(role)
    expect(text(first!.getAttribute('aria-describedby'))).toBe('Short Not good')
    // The other end of a range has the message too.
    if (second) expect(text(second.getAttribute('aria-describedby'))).toBe('Not good')
    // The label points at the control, or names it when it is no native control.
    const label = document.querySelector<HTMLLabelElement>('label[data-part="label"]')!
    if (label.htmlFor) expect(document.getElementById(label.htmlFor)).toBe(first)
  })

  it.each(CONTROLS)('%s outside an item has only the description of the page', (_, control, role) => {
    render(control)
    const [first, second] = screen.getAllByRole(role)
    expect(first!.getAttribute('aria-describedby')).toBe('hint')
    expect(first!.hasAttribute('aria-invalid')).toBe(false)
    expect(second?.hasAttribute('aria-describedby') ?? false).toBe(false)
  })

  it('names a slider, a rate, a segmented control and a switch, and a name of the page wins', () => {
    render(
      <>
        <IFormItem label="Volume"><ISlider /></IFormItem>
        <IFormItem label="Score"><IRate /></IFormItem>
        <IFormItem label="View"><ISegmented options={FRUIT} /></IFormItem>
        <IFormItem label="Notify"><ISwitch textOn="On" textOff="Off" /></IFormItem>
        <IFormItem label="Topic"><IChipGroup label="Topics" options={FRUIT} /></IFormItem>
        <IFormItem label="Level"><ISlider aria-label="Own name" /></IFormItem>
      </>,
    )
    for (const [role, name] of [['slider', 'Volume'], ['slider', 'Score'], ['radiogroup', 'View'], ['switch', 'Notify Off'], ['group', 'Topics'], ['slider', 'Own name']] as const)
      expect(screen.getByRole(role, { name })).toBeTruthy()
  })
})

describe('IModal', () => {
  it('opens with a name, asks to close, and is busy while onOk runs', async () => {
    const onCancel = vi.fn()
    let done = () => {}
    const onOk = vi.fn(() => new Promise<void>((resolve) => { done = resolve }))
    render(<IModal open title="Rename" onCancel={onCancel} onOk={onOk}><IInput aria-label="Name" /></IModal>)
    expect(screen.getByRole('dialog', { name: 'Rename' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    fireEvent.click(screen.getByRole('button', { name: /OK/ }))
    expect(onOk).toHaveBeenCalledTimes(1)
    await act(async () => done())
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it.each([
    [undefined, 'ispa-button--primary'],
    ['primary', 'ispa-button--primary'],
    ['danger', 'ispa-button--primary-danger'],
    ['default', 'ispa-button--default'],
  ])('draws OK as okType %s', async (okType, look) => {
    let done = () => {}
    render(<IModal open title="Delete" okText="Delete" okType={okType} onOk={() => new Promise<void>((resolve) => { done = resolve })}>Text</IModal>)
    const ok = screen.getByRole('button', { name: 'Delete' })
    expect([...ok.classList]).toContain(look)
    expect([...screen.getByRole('button', { name: 'Cancel' }).classList]).toContain('ispa-button--default')
    fireEvent.click(ok)
    expect([ok.getAttribute('aria-busy'), [...ok.classList].includes(look)]).toEqual(['true', true])
    await act(async () => done())
    expect(ok.getAttribute('aria-busy')).toBeNull()
  })

  describe('while the promise of OK is pending', () => {
    let settle: { fulfil: () => void; reject: () => void }
    const asked: string[] = []
    // The rejection belongs to the page: `finally` hands on a promise that is taken care of here.
    const save = () => {
      const work = new Promise<void>((resolve, reject) => (settle = { fulfil: resolve, reject: () => reject(new Error('no')) }))
      const settled = work.finally.bind(work)
      return Object.assign(work, { finally: (fn: () => void) => settled(fn).catch(() => {}) })
    }
    function Page() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" data-testid="page" onClick={() => setOpen(!open)}>Page</button>
          <IModal open={open} title="Rename" onOk={() => save().then(() => setOpen(false))} onCancel={() => void asked.push('cancel')} onClose={() => { asked.push('close'); setOpen(false) }}>Text</IModal>
        </>
      )
    }
    const dialog = () => document.querySelector('dialog')!
    const part = (name: string) => dialog().querySelector<HTMLButtonElement>(`[data-part="${name}"]`)!
    const nativeCancel = () => {
      const event = new Event('cancel', { cancelable: true })
      act(() => void dialog().dispatchEvent(event))
      return event.defaultPrevented
    }
    const ways: Record<string, () => void> = {
      Cancel: () => void fireEvent.click(part('cancel')),
      'the corner button': () => void fireEvent.click(part('close')),
      Escape: () => void fireEvent.keyDown(dialog(), { key: 'Escape' }),
      'the cancel event of the browser': () => void nativeCancel(),
      'a press on the dark area': () => {
        fireEvent.mouseDown(part('layout'))
        fireEvent.click(part('layout'))
      },
    }
    beforeEach(() => void (asked.length = 0))

    for (const [name, way] of Object.entries(ways))
      it(`${name} does not close it, and does again after a rejection`, async () => {
        const page = vi.fn(save)
        const onClose = vi.fn()
        const onCancel = vi.fn()
        render(<IModal open title="Rename" onOk={page} onCancel={onCancel} onClose={onClose}>Text</IModal>)
        fireEvent.click(part('ok'))
        way()
        expect(onCancel).not.toHaveBeenCalled()
        expect(onClose).not.toHaveBeenCalled()
        expect(dialog().open).toBe(true)
        await act(async () => settle.reject())
        way()
        expect(onCancel).toHaveBeenCalledTimes(1)
        expect(onClose).toHaveBeenCalledTimes(1)
      })

    it('Cancel and the corner button are disabled, and the cancel event is prevented', async () => {
      render(<Page />)
      expect(part('cancel').disabled || part('close').disabled).toBe(false)
      fireEvent.click(part('ok'))
      expect(part('cancel').disabled && part('close').disabled).toBe(true)
      expect(nativeCancel()).toBe(true)
      await act(async () => settle.fulfil())
      // The page closed it, as before.
      expect(dialog().open).toBe(false)
      expect(asked).toEqual([])
      expect(part('cancel').disabled || part('close').disabled).toBe(false)
    })

    it('a rejected OK leaves no unhandled rejection', async () => {
      const seen = vi.fn()
      process.on('unhandledRejection', seen)
      render(<Page />)
      fireEvent.click(part('ok'))
      await act(async () => settle.reject())
      await new Promise((resolve) => setTimeout(resolve))
      process.off('unhandledRejection', seen)
      expect(seen).not.toHaveBeenCalled()
      expect(dialog().open).toBe(true)
    })

    it('a dialog the page closed and opened again is not held by the old answer', () => {
      const onClose = vi.fn()
      const view = render(<IModal open title="Rename" onOk={save} onClose={onClose}>Text</IModal>)
      fireEvent.click(part('ok'))
      expect(part('cancel').disabled).toBe(true)
      view.rerender(<IModal open={false} title="Rename" onOk={save} onClose={onClose}>Text</IModal>)
      view.rerender(<IModal open title="Rename" onOk={save} onClose={onClose}>Text</IModal>)
      expect(part('cancel').disabled).toBe(false)
      fireEvent.click(part('cancel'))
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('the page can still close it', async () => {
      render(<Page />)
      fireEvent.click(part('ok'))
      fireEvent.click(screen.getByTestId('page'))
      expect(dialog().open).toBe(false)
      await act(async () => settle.fulfil())
      expect(dialog().open).toBe(false)
    })
  })
})

describe('ITabs', () => {
  it('moves the focus with the arrows past a disabled tab and keeps panels', () => {
    const onChange = vi.fn()
    render(
      <ITabs
        onChange={onChange}
        items={[
          { key: 'a', label: 'A', children: <input aria-label="draft" /> },
          { key: 'b', label: 'B', disabled: true },
          { key: 'c', label: 'C', children: 'Third' },
        ]}
      />,
    )
    fireEvent.change(screen.getByLabelText('draft'), { target: { value: 'kept' } })
    const [a, , c] = screen.getAllByRole('tab')
    a!.focus()
    fireEvent.keyDown(a!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(c)
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(c!)
    expect(onChange).toHaveBeenCalledWith('c')
    expect((screen.getByLabelText('draft') as HTMLInputElement).value).toBe('kept')
  })
})

describe('IPagination', () => {
  it('keeps the page after a new size, or with `keepOnResize="item"` the first item on screen', () => {
    const onChange = vi.fn()
    const resize = (keepOnResize: 'item' | 'page' | undefined, to: string) => {
      const { unmount } = render(<IPagination defaultCurrent={5} total={95} keepOnResize={keepOnResize} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
      fireEvent.click(screen.getByText(`${to} / page`))
      unmount()
      return onChange.mock.lastCall
    }
    expect(resize(undefined, '20')).toEqual([5, 20])
    expect(resize(undefined, '50')).toEqual([2, 50])
    expect(resize('item', '20')).toEqual([3, 20])
    expect(resize('item', '50')).toEqual([1, 50])
  })

  it('never goes past the end, and reports a new size once and the size that is on not at all', () => {
    const resize = (current: number, total: number, keepOnResize: 'item' | 'page', to: string) => {
      const onChange = vi.fn()
      const { unmount } = render(<IPagination current={current} pageSize={10} total={total} showSizeChanger keepOnResize={keepOnResize} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
      fireEvent.click(screen.getAllByText(`${to} / page`).at(-1)!)
      unmount()
      return onChange.mock.calls
    }
    for (const keep of ['item', 'page'] as const) {
      expect(resize(10, 95, keep, '20')).toEqual([[5, 20]])
      expect(resize(9, 12, keep, '20')).toEqual([[1, 20]])
      expect(resize(5, 0, keep, '20')).toEqual([[1, 20]])
      expect(resize(5, 95, keep, '10')).toEqual([])
    }
  })

  it('takes `keepOnResize` from the pagination of a table', () => {
    const onChange = vi.fn()
    const rows = Array.from({ length: 95 }, (_, i) => ({ key: i, name: `Row ${i + 1}` }))
    render(<ITable columns={[{ title: 'Name', dataIndex: 'name' }]} dataSource={rows} pagination={{ defaultCurrent: 5, keepOnResize: 'item' }} onChange={onChange} />)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    fireEvent.click(screen.getByText('20 / page'))
    expect(onChange.mock.calls.map(([pagination]) => pagination)).toEqual([{ current: 3, pageSize: 20, total: 95 }])
    expect(screen.getByText('Row 41')).toBeTruthy()
  })

  it('pages uncontrolled, and renders links with getHref', () => {
    const onChange = vi.fn()
    const { unmount } = render(<IPagination total={30} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /2/ }))
    expect(onChange).toHaveBeenCalledWith(2, 10)
    expect(document.querySelector('[aria-current="page"]')!.textContent).toBe('2')
    unmount()
    render(<IPagination total={30} getHref={(page) => `?page=${page}`} />)
    expect(screen.getByRole('link', { name: /3/ }).getAttribute('href')).toBe('?page=3')
  })
})

describe('ITable', () => {
  it('draws every cell once when it fits its box, with labels and roles, and changes nothing without the props', () => {
    const rows = [{ id: 1, name: 'Ada', city: 'London' }]
    const columns = [{ title: 'Name', dataIndex: 'name' }, { title: 'City', dataIndex: 'city', fold: 'lg' as const }, { title: <b>x</b>, key: 'x', label: 'Extra' }, { title: 'Actions', key: 'actions', label: false as const }]
    const { container, rerender } = render(<ITable rowKey="id" dataSource={rows} columns={columns} stack="md" caption="People" pagination={false} />)
    expect([...container.querySelectorAll('td')].map((cell) => cell.dataset.label)).toEqual([undefined, 'City', 'Extra', undefined])
    expect(screen.getByRole('table', { name: 'People' }).className).toContain('ispa-table__table--stack')
    expect(container.querySelector('.ispa-table')!.className).toMatch(/folds-lg .*stacks-md/)
    expect(container.querySelector('td:nth-child(2)')!.className).toContain('ispa-table__cell--fold-lg-label')
    rerender(<ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', dataIndex: 'name' }]} pagination={false} />)
    expect(container.innerHTML).not.toMatch(/role="table"|data-label|--stack|--fold|--fit/)
  })

  const rows = [{ id: 1, name: 'Pear' }, { id: 2, name: 'Apple' }]
  const names = () => [...document.querySelectorAll('tbody tr')].map((tr) => tr.lastElementChild!.textContent)

  it('sorts with a function, selects rows and pages', () => {
    const onSelect = vi.fn()
    const onChange = vi.fn()
    render(
      <ITable
        rowKey="id"
        dataSource={rows}
        columns={[{ title: 'Name', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) }]}
        rowSelection={{ onChange: onSelect }}
        onChange={onChange}
        pagination={{ pageSize: 1 }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(names()).toEqual(['Apple'])
    expect(onChange.mock.lastCall![2].order).toBe('ascend')
    fireEvent.click(screen.getAllByRole('checkbox')[1]!)
    expect(onSelect).toHaveBeenCalledWith([2], [rows[1]])
  })

  it('only reports a server sort, and says when it is empty', () => {
    const { unmount } = render(<ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', dataIndex: 'name', sorter: true }]} />)
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(names()).toEqual(['Pear', 'Apple'])
    unmount()
    render(<ITable columns={[{ title: 'Name', dataIndex: 'name' }]} dataSource={[]} emptyText="Nothing here" />)
    expect(document.body.textContent).toContain('Nothing here')
  })

  it('goes back to page 1 when it is sorted, and says so', () => {
    const [onChange, onPage] = [vi.fn(), vi.fn()]
    const columns = [{ title: 'Name', dataIndex: 'name', sorter: (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name) }]
    const { unmount } = render(<ITable rowKey="id" dataSource={rows} columns={columns} pagination={{ defaultCurrent: 2, pageSize: 1, onChange: onPage }} onChange={onChange} />)
    expect(names()).toEqual(['Apple'])
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(names()).toEqual(['Apple'])
    expect(document.querySelector('[aria-current="page"]')!.textContent).toBe('1')
    expect(onPage.mock.calls).toEqual([[1, 1]])
    expect(onChange.mock.calls).toEqual([[{ current: 1, pageSize: 1, total: 2 }, {}, { columnKey: 'name', field: 'name', order: 'ascend' }]])
    // On page 1 already: only the order is told.
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(onPage).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenCalledTimes(2)
    unmount()

    // A page that keeps `current` is asked, and nothing moves until it answers.
    const table = (current: number) => <ITable rowKey="id" dataSource={rows} columns={columns} pagination={{ current, pageSize: 1, onChange: onPage }} onChange={onChange} />
    const { rerender } = render(table(2))
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(onPage).toHaveBeenLastCalledWith(1, 1)
    expect(onChange.mock.lastCall![0].current).toBe(1)
    expect(document.querySelector('[aria-current="page"]')!.textContent).toBe('2')
    rerender(table(1))
    expect(names()).toEqual(['Apple'])
  })

  describe('the order of a column', () => {
    const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
    const order = () => screen.getByRole('columnheader', { name: /Name/ }).getAttribute('aria-sort')
    const sort = () => fireEvent.click(screen.getByRole('button', { name: /Name/ }))

    it('starts with `defaultSortOrder`, and is the table\'s from then on', () => {
      const onChange = vi.fn()
      render(<StrictMode><ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', dataIndex: 'name', sorter: byName, defaultSortOrder: 'ascend' }]} onChange={onChange} /></StrictMode>)
      expect([order(), names()]).toEqual(['ascending', ['Apple', 'Pear']])
      expect(onChange).not.toHaveBeenCalled()
      sort()
      expect([order(), names()]).toEqual(['descending', ['Pear', 'Apple']])
      sort()
      expect([order(), names()]).toEqual(['none', ['Pear', 'Apple']])
    })

    it('is the page\'s with `sortOrder`: a press only asks', () => {
      const onChange = vi.fn()
      const table = (sortOrder: 'ascend' | 'descend' | null) => (
        <ITable rowKey="id" dataSource={rows} columns={[{ key: 'id', title: 'Id', dataIndex: 'id', sorter: true }, { title: 'Name', dataIndex: 'name', sorter: byName, sortOrder }]} onChange={onChange} pagination={{ pageSize: 1 }} />
      )
      const { rerender } = render(table(null))
      sort()
      expect(onChange.mock.lastCall![2]).toEqual({ columnKey: 'name', field: 'name', order: 'ascend' })
      expect([order(), names()]).toEqual(['none', ['Pear']])
      rerender(table('ascend'))
      expect([order(), names()]).toEqual(['ascending', ['Apple']])
      sort()
      expect(onChange.mock.lastCall![2].order).toBe('descend')
      expect(order()).toBe('ascending')
      // A change of the page tells the order that is shown.
      fireEvent.click(screen.getByRole('button', { name: '2' }))
      expect(onChange.mock.lastCall![0].current).toBe(2)
      expect(onChange.mock.lastCall![2]).toEqual({ columnKey: 'name', field: 'name', order: 'ascend' })
      // One controlled column makes the others wait for the page too.
      fireEvent.click(screen.getByRole('button', { name: 'Id' }))
      expect(onChange.mock.lastCall![2]).toEqual({ columnKey: 'id', field: 'id', order: 'ascend' })
      expect(screen.getByRole('columnheader', { name: 'Id' }).getAttribute('aria-sort')).toBe('none')
    })

    it('shows the order of a server, and leaves the rows as they came', () => {
      render(<ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', dataIndex: 'name', sorter: true, sortOrder: 'ascend' }]} />)
      expect([order(), names()]).toEqual(['ascending', ['Pear', 'Apple']])
    })

    it('needs a sorter', () => {
      render(<ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', dataIndex: 'name', sortOrder: 'ascend', defaultSortOrder: 'ascend' }]} />)
      expect([order(), names()]).toEqual([null, ['Pear', 'Apple']])
    })
  })

  it('names each row checkbox with the first column that has a field', () => {
    render(
      <ITable
        rowKey="id"
        dataSource={[{ id: 1, name: ' Pear ' }, { id: 0, name: '' }, { id: 3, name: { first: 'x' } }, { id: 4, name: true }]}
        columns={[{ key: 'photo', render: () => 'photo' }, { title: 'Name', dataIndex: 'name', render: (_, record) => String(record.id) }]}
        rowSelection={{}}
      />,
    )
    expect(screen.getAllByRole('checkbox').map((box) => box.getAttribute('aria-label')))
      .toEqual(['Select all', 'Select row: Pear', 'Select row', 'Select row', 'Select row'])
    cleanup()
    render(<ITable rowKey="id" dataSource={rows} columns={[{ title: 'Name', render: (_, record) => record.name }]} rowSelection={{}} />)
    expect(screen.getAllByRole('checkbox')[1]!.getAttribute('aria-label')).toBe('Select row')
  })
})

it('renders on a server', () => {
  const html = renderToString(
    <IFormItem label="All">
      <IButton>b</IButton>
      <IInput type="password" defaultValue="x" showCount />
      <ITextarea autoSize />
      <ICheckboxGroup options={FRUIT} />
      <IRadioGroup options={FRUIT} />
      <ISelect options={FRUIT} name="s" />
      <IModal open title="t">c</IModal>
      <ITabs items={[{ key: 'a', label: 'A' }]} />
      <IPagination total={300} />
      <ITable dataSource={[]} columns={[]} />
    </IFormItem>,
  )
  expect(html).toContain('<table')
})
