import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

// jsdom does not send a form and says so on the console. A form is sent when its submit event has gone by and nothing prevented it.
let sent: Array<{ form: string; button: string }> = []
let submits: Event[] = []
const note = (event: Event) => void submits.push(event)
const count = (id = 'f') => {
  sent = submits.filter((event) => !event.defaultPrevented).map((event) => ({ form: (event.target as Element).id, button: ((event as SubmitEvent).submitter as HTMLButtonElement | null)?.value ?? '' }))
  return sent.filter((one) => one.form === id).length
}

beforeEach(() => {
  submits = []
  vi.spyOn(console, 'error').mockImplementation(() => {})
  window.addEventListener('submit', note)
})
afterEach(() => {
  window.removeEventListener('submit', note)
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const markup = (attributes = 'data-send-once=""', id = 'f') =>
  `<form id="${id}" method="post" ${attributes}><input name="title" value="x"><button name="do" value="draft">Draft</button><button name="do" value="publish">Publish</button><button formmethod="dialog" value="close">Close</button></form>`
const form = (id = 'f') => document.getElementById(id) as HTMLFormElement
const button = (value: string, id = 'f') => form(id).querySelector<HTMLButtonElement>(`button[value="${value}"]`)!

it('sends a form without the option as often as it is submitted', async () => {
  await mount(markup(''))
  button('draft').click()
  button('draft').click()
  expect(count()).toBe(2)
  expect(form().hasAttribute('data-sending')).toBe(false)
})

it('sends once, whichever way the next submit comes, and keeps the button that was pressed first', async () => {
  await mount(markup())
  button('publish').click()
  button('publish').click()
  button('draft').click()
  form().requestSubmit()
  form().requestSubmit(button('draft'))
  expect(count()).toBe(1)
  expect(sent[0]!.button).toBe('publish')
  // Nothing is disabled: a disabled button would lose its name and value.
  expect(form().querySelectorAll(':disabled')).toHaveLength(0)
  await flush()
  expect(form().hasAttribute('data-sending')).toBe(true)
  button('draft').click()
  expect(count()).toBe(1)
})

it('is not held by the validation of the browser', async () => {
  await mount(markup().replace('value="x"', 'required'))
  button('draft').click()
  expect(submits).toHaveLength(0)
  form().querySelector('input')!.value = 'now'
  button('draft').click()
  expect(count()).toBe(1)
})

it('is not held by a submit that a listener prevents, also one that runs last', async () => {
  await mount(markup())
  let refuse = true
  const last = (event: Event) => void (refuse && event.preventDefault())
  window.addEventListener('submit', last)
  button('draft').click()
  button('draft').click()
  await flush()
  expect(submits).toHaveLength(2)
  expect(count()).toBe(0)
  expect(form().hasAttribute('data-sending')).toBe(false)
  refuse = false
  button('draft').click()
  button('draft').click()
  expect(count()).toBe(1)
  window.removeEventListener('submit', last)
})

it('holds each form by itself', async () => {
  await mount(markup() + markup('data-send-once=""', 'g'))
  button('draft').click()
  button('draft', 'g').click()
  button('draft', 'g').click()
  expect(count()).toBe(1)
  expect(count('g')).toBe(1)
})

it('leaves a button that only closes a dialog alone', async () => {
  await mount(markup())
  button('close').click()
  button('draft').click()
  button('close').click()
  expect(count()).toBe(3)
})

it('opens after the given time, after a moment when the answer goes to another tab, and at once when the page says so', async () => {
  await mount(markup('data-send-once="5000"') + markup('data-send-once="" target="_blank"', 'tab') + markup('data-send-once=""', 'own'))
  vi.useFakeTimers()
  for (const id of ['f', 'tab', 'own']) button('draft', id).click()
  vi.advanceTimersByTime(900)
  for (const id of ['f', 'tab', 'own']) button('draft', id).click()
  expect([count(), count('tab'), count('own')]).toEqual([1, 1, 1])
  vi.advanceTimersByTime(200)
  for (const id of ['f', 'tab', 'own']) button('draft', id).click()
  expect([count(), count('tab'), count('own')]).toEqual([1, 2, 1])
  vi.advanceTimersByTime(4000)
  expect(form().hasAttribute('data-sending')).toBe(false)
  button('draft').click()
  expect(count()).toBe(2)
  form('own').dispatchEvent(new CustomEvent('ispa-send-again', { bubbles: true }))
  button('draft', 'own').click()
  expect(count('own')).toBe(2)
})

it('opens when the person stays on the page after all', async () => {
  await mount(markup() + markup('data-send-once="" target="_blank"', 'tab') + markup('data-send-once="" x-data', 'own'))
  const ask = (event: Event) => event.preventDefault()
  const leave = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
  button('draft').click()
  button('draft', 'tab').click()
  form('own').dispatchEvent(new CustomEvent('ispa-send-wait', { bubbles: true, detail: new Promise(() => {}) }))
  window.addEventListener('beforeunload', ask)
  leave()
  await flush()
  expect(form().hasAttribute('data-sending')).toBe(false)
  button('draft').click()
  expect(count()).toBe(2)
  // Their requests are not the one that the person called off.
  expect(form('tab').hasAttribute('data-sending')).toBe(true)
  expect(form('own').hasAttribute('data-sending')).toBe(true)
  window.removeEventListener('beforeunload', ask)
  // This time the page is left. A question about a link that is pressed later does not open the form.
  leave()
  window.addEventListener('beforeunload', ask)
  leave()
  window.removeEventListener('beforeunload', ask)
  await flush()
  button('draft').click()
  expect(count()).toBe(2)
})

it('opens when the frame that gets the answer has loaded it', async () => {
  const host = await mount(`${markup('data-send-once="" target="sink"')}<iframe name="sink"></iframe>`)
  button('draft').click()
  await flush()
  button('draft').click()
  expect(count()).toBe(1)
  host.querySelector('iframe')!.dispatchEvent(new Event('load'))
  expect(form().hasAttribute('data-sending')).toBe(false)
  button('draft').click()
  expect(count()).toBe(2)
})

it('holds a form that the page sends itself until the request settles, also when it fails', async () => {
  const requests: Array<{ resolve: (value?: unknown) => void; reject: (reason: Error) => void }> = []
  ;(window as unknown as { save: () => Promise<unknown> }).save = () => new Promise((resolve, reject) => requests.push({ resolve, reject }))
  await mount(markup(`data-send-once="" x-data x-on:submit.prevent="$dispatch('ispa-send-wait', save())"`))
  button('draft').click()
  button('publish').click()
  expect(requests).toHaveLength(1)
  expect(form().hasAttribute('data-sending')).toBe(true)
  requests[0]!.reject(new Error('offline'))
  await flush()
  expect(form().hasAttribute('data-sending')).toBe(false)
  button('draft').click()
  button('draft').click()
  expect(requests).toHaveLength(2)
  requests[1]!.resolve()
  await flush()
  button('draft').click()
  expect(requests).toHaveLength(3)
})

it('opens when the browser shows the page again from its back and forward cache', async () => {
  await mount(markup())
  button('draft').click()
  await flush()
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }))
  button('draft').click()
  expect(count()).toBe(1)
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  expect(form().hasAttribute('data-sending')).toBe(false)
  button('draft').click()
  expect(count()).toBe(2)
})
