// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import { IDatePicker, IRangePicker } from '../src/index.ts'
// jsdom has no popovers: the same stand-ins as the tests of the script use.
import '../../html/test/setup.ts'
// The components load this script when they mount. Loaded here first, no case has to wait for the disk.
import '@ispa-tech/element-html'

// The draft of a picker is in the script (`packages/html/test/picker-draft.test.ts`): here is what the component adds, its value and the callback.
afterEach(() => void (document.body.innerHTML = ''))

async function make(component: typeof IDatePicker | typeof IRangePicker, props: Record<string, unknown>) {
  const [onchange, ontexterror, sent] = [vi.fn(), vi.fn(), vi.fn()]
  const form = document.body.appendChild(document.createElement('form'))
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    sent(new FormData(form).getAll('at'))
  })
  const picker = mount(component as never, { target: form, props: { onchange, ontexterror, name: 'at', ...props } as never })
  flushSync()
  await vi.waitFor(() => expect(form.querySelector('[role="combobox"]')).not.toBeNull())
  const inputs = [...form.querySelectorAll<HTMLInputElement>('[role="combobox"]')]
  const type = (text: string, i = 0) => {
    inputs[i]!.focus()
    inputs[i]!.value = text
    inputs[i]!.dispatchEvent(new Event('input', { bubbles: true }))
    flushSync()
  }
  return { onchange, ontexterror, sent, form, inputs, type, done: () => unmount(picker) }
}

it('refused text stays, stops the form and is told to the page; the next date is sent', async () => {
  const f = await make(IDatePicker, { value: new Date(2026, 11, 14) })
  f.type('2026-02-30')
  f.form.requestSubmit()
  flushSync()
  expect(f.sent).not.toHaveBeenCalled()
  expect(f.onchange).not.toHaveBeenCalled()
  expect(f.inputs[0]!.value).toBe('2026-02-30')
  expect(f.form.querySelector('[data-part="error"]')!.textContent).toBe('Use the format YYYY-MM-DD')
  expect(f.ontexterror.mock.calls).toEqual([['Use the format YYYY-MM-DD']])
  f.type('2026-02-28')
  f.form.requestSubmit()
  expect(f.sent.mock.calls).toEqual([[['2026-02-28']]])
  expect(f.onchange.mock.calls).toEqual([[new Date(2026, 1, 28)]])
  expect(f.ontexterror).toHaveBeenLastCalledWith('')
  await f.done()
})

it('a pair chosen in the open panel reaches the value before the form is sent, and half of one stops it', async () => {
  const f = await make(IRangePicker, { value: [new Date(2026, 11, 10, 8), new Date(2026, 11, 14, 17)], showTime: true })
  const day = (iso: string) => {
    document.querySelector<HTMLElement>(`[role="gridcell"][data-date="${iso}"]`)!.click()
    flushSync()
  }
  f.inputs[0]!.click()
  day('2026-12-16')
  f.form.requestSubmit()
  expect(f.sent).not.toHaveBeenCalled()
  expect(f.ontexterror.mock.calls).toEqual([['Enter both dates']])
  day('2026-12-18')
  f.form.requestSubmit()
  expect(f.sent.mock.calls).toEqual([[['2026-12-16T08:00', '2026-12-18T17:00']]])
  expect(f.onchange.mock.lastCall).toEqual([[new Date(2026, 11, 16, 8), new Date(2026, 11, 18, 17)]])
  await f.done()
})
