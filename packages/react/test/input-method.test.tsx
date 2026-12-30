import '../../html/test/setup.ts'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { confirm, IConfirm, IDatePicker, IEditableText, IInput, IInputNumber, IPagination, IPopover, IRangePicker, ISelect, ITextarea, ITimePicker, ITimeRangePicker } from '../src'

// Synthetic events. That a browser sends them so is in packages/gate/src/input-method.spec.ts.

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
  // The place of a list is not tested here, and to work out the styles for it took jsdom almost a minute in CI.
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => (el as HTMLElement).style)
})
afterEach(cleanup)
const IME = [['composing', { isComposing: true, keyCode: 229 }], ['Safari, after compositionend', { isComposing: false, keyCode: 229 }]] as const
const put = (el: Element, value: string) => fireEvent.change(el, { target: { value } })
const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
/** An `input` event of a composition, or an ordinary one. */
const typed = (el: Element, value: string, isComposing: boolean) =>
  act(() => {
    setValue.call(el, value)
    el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
  })
const NAMES = ['Nguyễn Minh Vương', 'Đặng Thị Ngọc Hân']
const options = NAMES.map((value) => ({ value, label: value }))
// Not by role: the first such search in a file reads the styles of the whole page, which takes seconds on a busy machine.
const field = () => document.querySelector<HTMLInputElement>('input[role="combobox"]')!

describe.each(IME)('a key of an input method (%s)', (_name, init) => {
  const press = (el: Element, key: string) => fireEvent.keyDown(el, { key, ...init })

  it('does not search or confirm in a text field', () => {
    const heard = vi.fn()
    render(<><IInput type="search" defaultValue="Đ" aria-label="Find" onSearch={heard} onPressEnter={heard} /><ITextarea defaultValue="Đ" aria-label="Note" onPressEnter={heard} /></>)
    press(screen.getByLabelText('Find'), 'Enter')
    press(screen.getByLabelText('Note'), 'Enter')
    expect(heard).not.toHaveBeenCalled()
  })

  it('chooses no option and leaves the list open', () => {
    const onChange = vi.fn()
    render(<ISelect showSearch options={options} onChange={onChange} />)
    put(field(), 'Nguy')
    press(field(), 'Enter')
    press(field(), 'Escape')
    expect(onChange).not.toHaveBeenCalled()
    expect(field().getAttribute('aria-expanded')).toBe('true')
  })

  it.each([['date', <IDatePicker key="d" />], ['time', <ITimePicker key="t" />], ['range', <IRangePicker key="r" />], ['time range', <ITimeRangePicker key="s" />]])('leaves the text and the panel of a %s picker', (_kind, picker) => {
    const { container } = render(picker)
    const input = container.querySelector('input')!
    input.focus()
    fireEvent.click(input)
    expect(input.getAttribute('aria-expanded')).toBe('true')
    put(input, '1')
    press(input, 'Escape')
    press(input, 'Enter')
    expect([input.getAttribute('aria-expanded'), input.value, input.getAttribute('aria-invalid')]).toEqual(['true', '1', null])
  })

  it('does not settle a number or a page number', () => {
    const heard = vi.fn()
    render(<><IInputNumber value={1} max={5} aria-label="Copies" onPressEnter={heard} /><IPagination simple total={100} onChange={heard} /></>)
    press(screen.getByLabelText('Copies'), 'Enter')
    const page = document.querySelector('nav input')!
    put(page, '3')
    press(page, 'Enter')
    expect(heard).not.toHaveBeenCalled()
  })

  it('neither saves nor drops an edited text', () => {
    const { container } = render(<IEditableText value="Thư viện" label="Title" />)
    fireEvent.click(screen.getByRole('button'))
    put(screen.getByRole('textbox'), 'Thư viện Công giáo')
    press(screen.getByRole('textbox'), 'Enter')
    press(screen.getByRole('textbox'), 'Escape')
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('editing')
  })

  it('does not answer a confirm dialog', () => {
    const onOk = vi.fn()
    render(<IConfirm />)
    act(() => void confirm({ title: 'Delete', confirmText: 'Đặng'.normalize('NFD'), onOk }))
    const input = document.querySelector('[data-part="field"]')!
    put(input, 'Đặng'.normalize('NFC'))
    press(input, 'Enter')
    expect(onOk).not.toHaveBeenCalled()
    // The name counts in either form.
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onOk).toHaveBeenCalledOnce()
  })

  it('does not close a popover with a field in it', () => {
    render(<IPopover trigger="click" content={<input aria-label="Inside" />}><button type="button">Open</button></IPopover>)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    press(screen.getByLabelText('Inside'), 'Escape')
    expect(screen.queryByLabelText('Inside')).not.toBeNull()
  })
})

describe('a select with a search on a server', () => {
  it('asks for the finished text only, once', () => {
    const onSearch = vi.fn()
    render(<ISelect showSearch filterOption={false} options={options} onSearch={onSearch} />)
    typed(field(), 'x', false)
    fireEvent.compositionStart(field())
    for (const text of ['xD', 'xĐ', 'xĐă']) typed(field(), text, true)
    expect(field().value).toBe('xĐă')
    expect(onSearch.mock.calls).toEqual([['x']])
    fireEvent.compositionEnd(field())
    typed(field(), 'xĐă', false)
    expect(onSearch.mock.calls).toEqual([['x'], ['xĐă']])
    typed(field(), 'xĐăn', false)
    expect(onSearch).toHaveBeenLastCalledWith('xĐăn')
  })

  it.each([true, undefined])('does not take with Enter an answer to the text before that came during the composition (loading: %s)', (loading) => {
    const onChange = vi.fn()
    let answer = () => {}
    const Page = () => {
      const [found, setFound] = useState<typeof options>([])
      const [busy, setBusy] = useState<boolean | undefined>(false)
      answer = () => (setFound(options), setBusy(false))
      return <ISelect showSearch filterOption={false} options={found} loading={busy} onChange={onChange} onSearch={() => setBusy(loading)} />
    }
    render(<Page />)
    typed(field(), 'Ng', false)
    fireEvent.compositionStart(field())
    typed(field(), 'Nguyễn', true)
    act(() => answer())
    fireEvent.compositionEnd(field())
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
    expect(field().value).toBe('Nguyễn')
  })

  it.each([['with optionsFor', 'a'], ['without optionsFor', undefined]])('%s: offers the old results again when the composition was dropped', (_name, optionsFor) => {
    const onChange = vi.fn()
    const onSearch = vi.fn()
    const Page = () => {
      const [found, setFound] = useState<typeof options>([])
      return <ISelect showSearch filterOption={false} options={found} optionsFor={optionsFor} onChange={onChange} onSearch={(text) => (onSearch(text), setFound(options))} />
    }
    render(<Page />)
    typed(field(), 'a', false)
    fireEvent.compositionStart(field())
    typed(field(), 'ab', true)
    expect(field().getAttribute('aria-activedescendant')).toBeNull()
    typed(field(), 'a', true)
    fireEvent.compositionEnd(field())
    expect(onSearch.mock.calls).toEqual([['a']])
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onChange.mock.calls[0]?.[0]).toBe(NAMES[0])
  })
})

describe('a pause in a composition', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

  it('tells the text once, and its answer can be chosen after the end', () => {
    const onSearch = vi.fn()
    const onChange = vi.fn()
    const Page = () => {
      const [found, setFound] = useState<typeof options>([])
      return <ISelect showSearch filterOption={false} options={found} onChange={onChange} onSearch={(text) => (onSearch(text), setTimeout(() => setFound([...options]), 50))} />
    }
    render(<Page />)
    fireEvent.compositionStart(field())
    for (const text of ['N', 'Ng', 'Nguy']) typed(field(), text, true)
    wait(399)
    expect(onSearch).not.toHaveBeenCalled()
    wait(1)
    expect(onSearch.mock.calls).toEqual([['Nguy']])
    wait(50)
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true, keyCode: 229 })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.compositionEnd(field())
    wait(1000)
    expect(onSearch).toHaveBeenCalledOnce()
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onChange.mock.calls[0]?.[0]).toBe(NAMES[0])
  })

  it.each([['before the pause', 0], ['after a pause', 400]])('a composition that was dropped %s offers nothing until the answer comes', (_name, pause) => {
    const onChange = vi.fn()
    let show = (_found: typeof options) => {}
    const Page = () => {
      const [found, setFound] = useState([{ value: 'old', label: 'Old' }])
      show = setFound
      return <ISelect showSearch filterOption={false} options={found} onChange={onChange} />
    }
    render(<Page />)
    typed(field(), 'her', false)
    fireEvent.compositionStart(field())
    if (pause) {
      typed(field(), 'heron', true)
      wait(pause)
    }
    typed(field(), 'herons', true)
    typed(field(), pause ? 'heron' : 'her', true)
    fireEvent.compositionEnd(field())
    expect(field().getAttribute('aria-activedescendant')).toBeNull()
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
    act(() => show(options))
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(onChange.mock.calls[0]?.[0]).toBe(NAMES[0])
  })

  it('tells nothing after the text is as before, the list closed, or the field is gone', () => {
    const onSearch = vi.fn()
    const page = render(<ISelect showSearch filterOption={false} options={options} onSearch={onSearch} />)
    typed(field(), 'a', false)
    fireEvent.compositionStart(field())
    for (const text of ['ab', 'a']) typed(field(), text, true)
    wait(1000)
    fireEvent.compositionEnd(field())
    expect(onSearch.mock.calls).toEqual([['a']])
    fireEvent.compositionStart(field())
    typed(field(), 'ab', true)
    fireEvent.blur(field())
    wait(1000)
    typed(field(), 'abc', true)
    page.unmount()
    wait(1000)
    expect(onSearch.mock.calls).toEqual([['a']])
  })
})
