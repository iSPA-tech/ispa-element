import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Activity, StrictMode, type ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { ICheckbox, IDatePicker, IFormItem, IInput, IInputNumber, ISelect, ISwitch, IspaProvider, useIspaForm, type IspaForm, type IspaFormOptions } from '../src'

let errors: unknown[][] = []
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation((...args) => void errors.push(args)))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  expect(errors).toEqual([])
  errors = []
  vi.restoreAllMocks()
})

interface Person { name: string; email: string; age: number | null; rows: Array<{ id: number; title: string }>; address?: { city: string }; ok: boolean }
const blank: Person = { name: '', email: 'ann@home.org', age: 0, rows: [], ok: false }
let form: IspaForm<Person>

function Page({ options, children }: { options: Partial<IspaFormOptions<Person>>; children?: ReactNode }) {
  form = useIspaForm<Person>({ initial: blank, fields: { name: { label: 'Name', rules: [{ required: true }] }, email: { label: 'Email', rules: [{ type: 'email' }] } }, onSubmit: () => {}, ...options })
  return (
    <form {...form.props}>
      <IFormItem {...form.item('name')}><IInput {...form.control('name')} /></IFormItem>
      <IFormItem {...form.item('email')}><IInput {...form.control('email')} /></IFormItem>
      {form.values.rows.map((row, i) => (
        <IFormItem key={row.id} {...form.item(`rows.${i}.title`)}><IInput {...form.control(`rows.${i}.title`)} data-row={row.id} /></IFormItem>
      ))}
      {children}
      <button type="submit">Save</button>
      <button type="reset">Undo</button>
    </form>
  )
}
const show = (options: Partial<IspaFormOptions<Person>> = {}, children?: ReactNode) => render(<StrictMode><Page options={options}>{children}</Page></StrictMode>)
const field = (label: string) => screen.getByLabelText(new RegExp(label)) as HTMLInputElement
const type = (label: string, value: string) => act(async () => void fireEvent.change(field(label), { target: { value } }))
const save = () => act(async () => void fireEvent.submit(document.querySelector('form')!))
const alerts = () => screen.queryAllByRole('alert').map((one) => one.textContent)
const later = <T,>() => {
  let done!: (value: T) => void
  let fail!: (reason: unknown) => void
  const promise = new Promise<T>((resolve, reject) => { done = resolve; fail = reject })
  return { promise, done, fail }
}

describe('useIspaForm', () => {
  it('says what is wrong at the first submit, moves the focus there, and sends what was checked', async () => {
    const onSubmit = vi.fn()
    const onFailed = vi.fn()
    show({ onSubmit, onFailed })
    expect(field('Name').getAttribute('aria-required')).toBe('true')
    await type('Email', 'nobody')
    expect(alerts()).toEqual([])
    await save()
    expect(alerts()).toEqual(['Please enter Name', 'Email is not a valid email'])
    expect(document.activeElement).toBe(field('Name'))
    expect(document.getElementById(field('Name').getAttribute('aria-describedby')!)?.textContent).toBe('Please enter Name')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onFailed).toHaveBeenCalledWith({ errors: { name: ['Please enter Name'], email: ['Email is not a valid email'] }, outOfDate: false })
    // From now on each change is checked.
    await type('Name', 'Ann')
    expect(alerts()).toEqual(['Email is not a valid email'])
    await type('Email', 'ann@work.org')
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
    // 0, false and [] are values.
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: 'Ann', email: 'ann@work.org', age: 0, rows: [], ok: false })
    expect(form.pending).toBe(false)
  })

  it('takes no second submit until the promise settles, also from one task, and also when it fails', async () => {
    const answer = later<void>()
    const onSubmit = vi.fn((_: Person, { setErrors }) => answer.promise.catch(() => setErrors({ name: 'Taken' })))
    show({ initial: { ...blank, name: 'Ann' }, onSubmit })
    await act(async () => {
      fireEvent.submit(document.querySelector('form')!)
      fireEvent.submit(document.querySelector('form')!)
    })
    await save()
    expect([onSubmit.mock.calls.length, form.pending]).toEqual([1, true])
    await act(async () => answer.fail(new Error('422')))
    expect([form.pending, alerts()]).toEqual([false, ['Taken']])
    expect(document.activeElement).toBe(field('Name'))
    // The server said it about this value: another submit may ask again, another value has no message.
    await type('Name', 'Anna')
    expect(alerts()).toEqual([])
    await save()
    expect(onSubmit).toHaveBeenCalledTimes(2)
  })

  it('gives an exception of onSubmit to the page and is ready again', async () => {
    const refused: unknown[] = []
    const listen = (reason: unknown) => void refused.push(reason)
    process.on('unhandledRejection', listen)
    show({ initial: { ...blank, name: 'Ann' }, onSubmit: () => Promise.reject(new Error('down')) })
    await save()
    await act(() => new Promise((done) => setTimeout(done, 5)))
    process.off('unhandledRejection', listen)
    expect([String(refused[0]), form.pending]).toEqual(['Error: down', false])
  })

  it('checks again what was typed during a check, and sends only that', async () => {
    const asked: Array<{ value: unknown; answer: ReturnType<typeof later<void>> }> = []
    const validator = (_: unknown, value: unknown) => { const answer = later<void>(); asked.push({ value, answer }); return answer.promise }
    const onSubmit = vi.fn()
    show({ initial: { ...blank, name: 'Ann' }, fields: { name: { label: 'Name', rules: [{ validator }] } }, onSubmit })
    await save()
    await type('Name', 'Bob')
    await act(async () => asked[0]!.answer.done())
    expect([asked.map((one) => one.value), onSubmit.mock.calls.length]).toEqual([['Ann', 'Bob'], 0])
    await act(async () => asked[1]!.answer.done())
    expect(onSubmit.mock.calls.map(([values]) => values.name)).toEqual(['Bob'])
  })

  it('gives up when a rule writes a new value each time, and says that nothing was judged', async () => {
    vi.useFakeTimers()
    let n = 0
    const onFailed = vi.fn()
    const onSubmit = vi.fn()
    show({ fields: { name: { rules: [{ validator: async () => { await Promise.resolve(); form.set('name', String(n++)) } }] } }, onFailed, onSubmit })
    fireEvent.submit(document.querySelector('form')!)
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect([n, onSubmit.mock.calls.length, onFailed.mock.calls]).toEqual([11, 0, [[{ errors: {}, outOfDate: true }]]])
    expect(form.pending).toBe(false)
  })

  it('checks again when a field changes while a slow check of a wrong value runs', async () => {
    vi.useFakeTimers()
    try {
      const rules = [{ validator: async () => { await new Promise((done) => setTimeout(done, 400)); throw new Error('Taken') } }]
      show({ fields: { name: { label: 'Name', rules } } })
      await save()
      await act(async () => void (await vi.advanceTimersByTimeAsync(500)))
      expect(alerts()).toEqual(['Taken'])
      await type('Name', 'a')
      await act(async () => void (await vi.advanceTimersByTimeAsync(260)))
      expect(alerts()).toEqual([])
      act(() => form.set('email', 'ann@work.org'))
      await act(async () => void (await vi.advanceTimersByTimeAsync(900)))
      expect(alerts()).toEqual(['Taken'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('is not pending when it comes back after React hid it during a submit', async () => {
    const page = (mode: 'visible' | 'hidden') => <Activity mode={mode}><Page options={{ initial: { ...blank, name: 'Ann' }, onSubmit: () => new Promise(() => {}) }} /></Activity>
    const { rerender } = render(page('visible'))
    await save()
    expect(form.pending).toBe(true)
    await act(async () => rerender(page('hidden')))
    await act(async () => rerender(page('visible')))
    expect([form.pending, field('Name').value]).toEqual([false, 'Ann'])
  })

  it('lets a slow answer about an old value say nothing', async () => {
    const answers: Record<string, ReturnType<typeof later<void>>> = {}
    const validator = (_: unknown, value: unknown) => (answers[String(value)] = later<void>()).promise
    show({ fields: { name: { label: 'Name', rules: [{ validator }] } } })
    await save()
    await act(async () => answers['']!.fail('Empty'))
    expect(alerts()).toEqual(['Empty'])
    await type('Name', 'A')
    await type('Name', 'AB')
    await act(async () => answers['AB']!.done())
    expect(alerts()).toEqual([])
    await act(async () => answers['A']!.fail('Too short'))
    expect(alerts()).toEqual([])
  })

  it('takes the old message away when the answer about the new value takes long', async () => {
    vi.useFakeTimers()
    show({ fields: { name: { rules: [{ validator: (_, value) => (value ? new Promise<void>(() => {}) : Promise.reject('Empty')) }] } } })
    fireEvent.submit(document.querySelector('form')!)
    await act(() => vi.advanceTimersByTimeAsync(0))
    fireEvent.change(document.querySelector('input')!, { target: { value: 'A' } })
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(alerts()).toEqual(['Empty'])
    await act(() => vi.advanceTimersByTimeAsync(250))
    expect(alerts()).toEqual([])
  })

  it('tells what of a server answer it did not show', async () => {
    const answer = later<void>()
    let left: unknown
    show({
      initial: { ...blank, name: 'Ann' },
      onSubmit: async (_, { setErrors }) => { await answer.promise; left = setErrors({ name: ['Taken', 'Too short'], email: 'Used', constructor: 'No field' }) },
    })
    await save()
    await type('Name', 'Bob')
    await act(async () => answer.done())
    expect(left).toEqual({ unknown: { constructor: ['No field'] }, stale: { name: ['Taken', 'Too short'] } })
    expect(alerts()).toEqual(['Used'])
  })

  it('keeps a message at its row when rows move, also one that arrives after the move', async () => {
    const rows = [{ id: 1, title: '' }, { id: 2, title: 'Two' }, { id: 3, title: '' }]
    const answer = later<void>()
    show({
      initial: { ...blank, name: 'Ann', rows },
      fields: ({ rows }) => Object.fromEntries(rows.map((_, i) => [`rows.${i}.title`, { label: `Row ${i}`, rules: [{ required: true, message: 'Title?' }] }])),
      onSubmit: async (_, { setErrors }) => { await answer.promise; setErrors({ 'rows.0.title': 'Used' }) },
    })
    const marked = () => [...document.querySelectorAll('[aria-invalid=true]')].map((one) => (one as HTMLElement).dataset.row)
    await save()
    expect(marked()).toEqual(['1', '3'])
    await act(async () => form.set('rows', (all) => [all[1]!, all[2]!, all[0]!]))
    expect(marked()).toEqual(['3', '1'])
    await act(async () => form.set('rows', (all) => all.filter((row) => row.id !== 3)))
    expect(marked()).toEqual(['1'])
    await act(async () => form.set('rows.1.title', 'One'))
    expect(marked()).toEqual([])
    await save()
    // Sent as [2, 1]: the message about index 0 is about row 2.
    await act(async () => form.set('rows', (all) => [...all].reverse()))
    await act(async () => answer.done())
    expect(marked()).toEqual(['2'])
  })

  it('compares two fields with the values that are checked, and checks the message of one when the other changes', async () => {
    const onSubmit = vi.fn()
    show({ initial: { ...blank, name: 'a', email: 'b' }, fields: (values) => ({ email: { rules: [{ validator: (_, value) => value === values.name || new Error('Not the same') }] } }), onSubmit })
    await save()
    expect(alerts()).toEqual(['Not the same'])
    await act(async () => form.set('name', 'b'))
    expect(alerts()).toEqual([])
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('takes one function that checks all values', async () => {
    const onSubmit = vi.fn()
    const check = vi.fn(async ({ name, email }: Person) => ({ name: name ? undefined : 'Enter a name', email: email.includes(name) && name ? ['Not your name'] : undefined }))
    show({ fields: undefined, check, onSubmit }, null)
    await save()
    expect([...document.querySelectorAll('[role=alert]')].map((one) => one.textContent)).toEqual(['Enter a name'])
    // The other field says it at the next submit, not while the first one is typed.
    await act(async () => form.set('name', 'ann'))
    expect(alerts()).toEqual([])
    await save()
    expect(alerts()).toEqual(['Not your name'])
    await act(async () => form.set('name', 'bob'))
    expect(alerts()).toEqual([])
    await save()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('goes back to the first values by a reset button, and ends the submit that runs', async () => {
    const answer = later<void>()
    let submission: { signal: AbortSignal; setErrors: (errors: Record<string, string>) => { stale: object } } | undefined
    const onSubmit = vi.fn(async (_: Person, given) => { submission = given; await answer.promise })
    show({ onSubmit })
    await save()
    await type('Email', 'x')
    await act(async () => void fireEvent.click(screen.getByText('Undo')))
    expect([field('Name').value, field('Email').value, alerts()]).toEqual(['', 'ann@home.org', []])
    await type('Name', 'Ann')
    await save()
    // A press on the button does nothing now; the page may end it.
    await act(async () => void fireEvent.click(screen.getByText('Undo')))
    expect([form.values.name, form.pending, submission!.signal.aborted]).toEqual(['Ann', true, false])
    await act(async () => form.reset({ ...blank, name: 'Cid' }))
    expect([form.values.name, form.pending, submission!.signal.aborted]).toEqual(['Cid', false, true])
    expect(submission!.setErrors({ name: 'Taken' }).stale).toEqual({ name: ['Taken'] })
    await act(async () => answer.done())
    expect([alerts(), form.values.name]).toEqual([[], 'Cid'])
    await type('Name', 'Dan')
    await act(async () => form.reset())
    expect(form.values.name).toBe('Cid')
  })

  it('sends nothing after it is gone, and tells a running request', async () => {
    const check = later<void>()
    const onSubmit = vi.fn()
    const page = show({ fields: { name: { rules: [{ validator: () => check.promise }] } }, onSubmit })
    await save()
    page.unmount()
    await act(async () => check.done())
    expect(onSubmit).not.toHaveBeenCalled()

    let signal!: AbortSignal
    const second = show({ initial: { ...blank, name: 'Ann' }, onSubmit: (_, given) => { signal = given.signal; return new Promise(() => {}) } })
    await save()
    expect(signal.aborted).toBe(false)
    second.unmount()
    expect(signal.aborted).toBe(true)
  })

  it('checks some fields without moving the focus, as for a step', async () => {
    show()
    let result: boolean[] = []
    await act(async () => { result = [await form.validate(['email']), await form.validate(['name']), await form.validate()] })
    expect([result, alerts(), document.activeElement === document.body]).toEqual([[true, false, false], ['Please enter Name'], true])
  })

  it('works with the controls, and the browser reads the same values', async () => {
    const onSubmit = vi.fn()
    function Controls() {
      const more = useIspaForm({
        initial: { on: false, agree: false, size: 'm' as string | null, many: 2 as number | null, day: null as Date | null },
        fields: { on: { label: 'On' }, agree: { label: 'Agree', rules: [{ validator: (_, value) => value === true || new Error('Agree first') }] }, size: { label: 'Size' }, many: { label: 'Many' }, day: { label: 'Day' } },
        onSubmit,
      })
      return (
        <form {...more.props} aria-label="more">
          <IFormItem {...more.item('on')}><ISwitch {...more.control('on')} /></IFormItem>
          <IFormItem {...more.item('agree')} label={undefined}><ICheckbox {...more.checked('agree')}>Agree</ICheckbox></IFormItem>
          <IFormItem {...more.item('size')}><ISelect {...more.control('size')} allowClear options={[{ value: 'm', label: 'M' }]} /></IFormItem>
          <IFormItem {...more.item('many')}><IInputNumber {...more.control('many')} /></IFormItem>
          <IFormItem {...more.item('day')}><IDatePicker {...more.control('day')} /></IFormItem>
          <button type="button" onClick={() => more.reset()}>Clear</button>
        </form>
      )
    }
    render(<StrictMode><Controls /></StrictMode>)
    const el = document.querySelector('form')!
    await act(async () => void fireEvent.submit(el))
    expect([alerts(), document.activeElement]).toEqual([['Agree first'], screen.getByRole('checkbox')])
    fireEvent.click(screen.getByRole('switch'))
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.change(field('Day'), { target: { value: 'never' } })
    fireEvent.blur(field('Day'))
    await act(async () => void fireEvent.submit(el))
    // The date field refused its text, so nothing is sent, and a reset takes the text away.
    expect(onSubmit).not.toHaveBeenCalled()
    await act(async () => void fireEvent.click(screen.getByText('Clear')))
    await act(() => new Promise((done) => setTimeout(done, 5)))
    expect(field('Day').value).toBe('')
    fireEvent.click(screen.getByRole('checkbox'))
    expect(new FormData(el).get('size')).toBe('m')
    fireEvent.click(document.querySelector('[data-part="clear"]')!)
    await act(async () => void fireEvent.submit(el))
    expect(onSubmit.mock.calls[0]![0]).toEqual({ on: false, agree: true, size: null, many: 2, day: null })
  })

  it('has the texts of the provider, and draws on a server', async () => {
    render(<IspaProvider t={(key, fallback) => (key === 'ispa.form.required' ? 'Hãy nhập ${label}' : fallback)}><Page options={{}} /></IspaProvider>)
    await save()
    expect(alerts()).toEqual(['Hãy nhập Name'])
    expect(renderToString(<Page options={{}} />)).toContain('for="_R_0_-name"')
  })

  it('knows its names and their types', () => {
    show()
    expectTypeOf(form.values).toEqualTypeOf<Person>()
    expectTypeOf(form.control('age').value).toEqualTypeOf<number | null>()
    expectTypeOf(form.control('rows.0.title').value).toEqualTypeOf<string>()
    expectTypeOf(form.control('address.city').value).toEqualTypeOf<string>()
    // @ts-expect-error there is no such field
    form.item('nmae')
    const wrong = () => {
      // @ts-expect-error a number is no name
      form.set('name', 4)
    }
    expect(wrong).toBeTypeOf('function')
  })
})
