import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {}, focusSoon: (find: () => HTMLElement | null) => find()?.focus() }))

// The behaviour matrix of a time range in `<ispa-picker>`: what is typed, what the fields show and what the form sends.

type Pair = [string, string]
const OLD: Pair = ['08:00', '17:30']
const EMPTY: Pair = ['', '']
/** A refused pair: the form sends neither of the two names. */
const NONE = [null, null]

const make = (tag = '', [from, to]: Pair = OLD, kind = 'time', more = '') => {
  document.body.innerHTML = `<form><ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base" ${tag}><span class="ispa-picker__field"><input type="${kind}" name="from" value="${from}"><input type="${kind}" name="to" value="${to}"><span class="ispa-picker__suffix"><svg class="ispa-picker__icon"></svg></span></span></ispa-picker>${more}<button type="reset">Reset</button></form>`
  const form = document.querySelector('form')!
  const el = document.querySelector('ispa-picker')!
  const heard = vi.fn()
  el.addEventListener('change', heard)
  const [start, end] = [...el.querySelectorAll<HTMLInputElement>('[role="combobox"]')] as [HTMLInputElement, HTMLInputElement]
  const line = (part: string) => el.querySelector(`[data-part="${part}"]`)?.textContent ?? ''
  return {
    el, form, start, end, heard,
    sent: () => [new FormData(form).get('from'), new FormData(form).get('to')],
    shown: () => [start.value, end.value],
    hint: () => line('hint'),
    error: () => line('error'),
  }
}
type Made = ReturnType<typeof make>

const key = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
/** Type into a field and go on with Enter or Tab; after Tab the focus is where the browser would put it. */
const put = (input: HTMLInputElement, text: string, name: string, next: HTMLInputElement | null) => {
  input.focus()
  input.value = text
  key(input, name)
  if (next) next.focus()
  else input.blur()
}
const both = (made: Made, [from, to]: Pair, name: string) => {
  put(made.start, from, name, made.end)
  put(made.end, to, name, null)
}

afterEach(() => void (document.body.innerHTML = ''))

const MODES = { released: '', swap: 'auto-swap', refuse: 'auto-swap="false"', overnight: 'allow-overnight', overnightOverRefuse: 'allow-overnight auto-swap="false"' }
type Mode = keyof typeof MODES
type Result = { sent: Pair | typeof NONE; shown?: Pair; hint?: string; error?: string }
const NEXT_DAY = 'Next day'
const SWAPPED = 'Swapped'
const REFUSED = 'The end is before the start'

const night: Result = { sent: ['22:00', '06:00'], hint: NEXT_DAY }
/** An end before the start, typed over the old pair: what each mode makes of it. */
const PAST_MIDNIGHT: Record<Mode, Result> = {
  released: { sent: ['06:00', '22:00'] },
  swap: { sent: ['06:00', '22:00'], hint: SWAPPED },
  refuse: { sent: NONE, shown: ['22:00', '06:00'], error: REFUSED },
  overnight: night,
  overnightOverRefuse: night,
}
const over: Result = { sent: ['19:00', '17:30'], hint: NEXT_DAY }
const ONE_END_OVER_OLD: Record<Mode, Result> = {
  released: { sent: ['17:30', '19:00'] },
  swap: { sent: ['17:30', '19:00'], hint: SWAPPED },
  refuse: { sent: NONE, shown: ['19:00', '17:30'], error: REFUSED },
  overnight: over,
  overnightOverRefuse: over,
}
const same = (sent: Pair): Record<Mode, Result> => ({ released: { sent }, swap: { sent }, refuse: { sent }, overnight: { sent }, overnightOverRefuse: { sent } })

const check = (made: Made, { sent, shown = sent as Pair, hint = '', error = '' }: Result) => {
  expect(made.sent()).toEqual(sent)
  expect(made.shown()).toEqual(shown)
  expect(made.hint()).toBe(hint)
  expect(made.error()).toBe(error)
  expect(made.end.getAttribute('aria-invalid')).toBe(error ? 'true' : null)
}

describe.each(Object.keys(MODES) as Mode[])('time range, %s', (mode) => {
  const tag = MODES[mode]

  describe.each(['Enter', 'Tab'])('with %s', (name) => {
    it('one end typed into an empty pair is in the form as typed, alone', () => {
      const made = make(tag, EMPTY)
      put(made.start, '14:00', name, null)
      check(made, { sent: ['14:00', ''] })
    })

    it('one end typed past the old other end, then leaving', () => {
      const made = make(tag)
      put(made.start, '19:00', name, null)
      check(made, ONE_END_OVER_OLD[mode])
    })

    it('both ends typed in order', () => {
      const made = make(tag)
      both(made, ['09:00', '12:00'], name)
      check(made, same(['09:00', '12:00'])[mode])
    })

    it('a pair that passes midnight', () => {
      const made = make(tag)
      both(made, ['22:00', '06:00'], name)
      check(made, PAST_MIDNIGHT[mode])
    })

    it('a pair that passes midnight typed into an empty pair', () => {
      const made = make(tag, EMPTY)
      both(made, ['22:00', '06:00'], name)
      // The start was a value before the end was typed; the refused end takes both out of the form.
      check(made, mode === 'refuse' ? { sent: NONE, shown: ['22:00', '06:00'], error: REFUSED } : PAST_MIDNIGHT[mode])
    })

    it('text that is no time stays with the reason, and the form sends neither end', () => {
      const made = make(tag)
      put(made.start, '25:99', name, null)
      expect([made.sent(), made.shown(), made.error()]).toEqual([NONE, ['25:99', '17:30'], 'Use the format HH:mm'])
      expect([made.start, made.end].map((input) => input.getAttribute('aria-invalid'))).toEqual(['true', null])
    })

    it('both ends the same time', () => {
      const made = make(tag)
      both(made, ['09:00', '09:00'], name)
      check(made, same(['09:00', '09:00'])[mode])
    })
  })

  it('Escape with typed text that was not read drops it', () => {
    const made = make(tag)
    made.start.focus()
    made.start.click()
    made.start.value = '19:00'
    key(made.start, 'Escape')
    made.start.blur()
    check(made, { sent: OLD })
  })

  it('Escape after Enter drops the end that waits; an overnight end was a value already', () => {
    const made = make(tag)
    made.start.focus()
    made.start.click()
    made.start.value = '19:00'
    key(made.start, 'Enter')
    key(made.start, 'Escape')
    made.start.blur()
    check(made, mode.startsWith('overnight') ? over : { sent: OLD })
  })

  it('a submit while a typed end waits in its field sends the old pair, or nothing where the shown pair is refused', () => {
    const made = make(tag)
    made.start.focus()
    made.start.value = '19:00'
    key(made.start, 'Enter')
    expect(made.sent()).toEqual(mode.startsWith('overnight') ? ['19:00', '17:30'] : mode === 'refuse' ? NONE : OLD)
    expect(made.shown()).toEqual(['19:00', '17:30'])
  })
})

describe('auto-swap="false"', () => {
  const tag = MODES.refuse

  it('emits nothing, keeps both times after the focus left and after the panel was opened again', () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Tab')
    expect(made.heard).not.toHaveBeenCalled()
    made.end.focus()
    made.end.click()
    expect(made.shown()).toEqual(['18:00', '09:00'])
    expect(made.el.querySelector<HTMLButtonElement>('[role="dialog"] button:last-of-type')!.disabled).toBe(true)
    key(made.end, 'Escape')
    check(made, { sent: OLD })
  })

  it('takes the pair once it is in order', () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Enter')
    put(made.end, '20:00', 'Enter', null)
    check(made, { sent: ['18:00', '20:00'] })
  })

  it('from an empty pair keeps the start in its native input and sends nothing while the end is refused', () => {
    const made = make(tag, EMPTY)
    both(made, ['18:00', '09:00'], 'Tab')
    check(made, { sent: NONE, shown: ['18:00', '09:00'], error: REFUSED })
    expect(natives(made).map((native) => native.value)).toEqual(['18:00', ''])
  })

  it('OK in the panel is off for an end before the start', () => {
    const made = make(tag)
    made.end.click()
    document.querySelector<HTMLElement>('[data-column="hour"] [data-value="7"]')!.click()
    const ok = made.el.querySelector<HTMLButtonElement>('[role="dialog"] button:last-of-type')!
    expect(ok.disabled).toBe(true)
    expect(made.error()).toBe(REFUSED)
    expect(made.sent()).toEqual(NONE)
  })

  const natives = (made: Made) => [...made.el.querySelectorAll<HTMLInputElement>('input:not([role])')]

  it('keeps the old values in the native inputs, and gives them their names back with a pair in order', () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Tab')
    expect(natives(made).map((native) => [native.value, native.name, native.disabled])).toEqual([['08:00', '', false], ['17:30', '', false]])
    expect([made.start.disabled, made.end.disabled]).toEqual([false, false])
    put(made.end, '20:00', 'Enter', null)
    expect(natives(made).map((native) => native.name)).toEqual(['from', 'to'])
  })

  it('withholds a name that the page writes while the pair is refused', async () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Tab')
    natives(made)[0]!.setAttribute('name', 'begin')
    await Promise.resolve()
    expect([...new FormData(made.form).keys()]).toEqual([])
    put(made.end, '20:00', 'Enter', null)
    expect([...new FormData(made.form).keys()]).toEqual(['begin', 'to'])
  })

  it('gives the names back when the tag is removed, and when it takes an option that accepts the pair', () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Tab')
    expect(made.sent()).toEqual(NONE)
    made.el.setAttribute('allow-overnight', '')
    expect(made.sent()).toEqual(OLD)
    made.el.removeAttribute('allow-overnight')
    expect(made.sent()).toEqual(NONE)
    const inputs = natives(made)
    made.el.remove()
    expect(inputs.map((native) => native.name)).toEqual(['from', 'to'])
  })

  it('marks a value of the page in that order and sends it, and a preset in that order is not taken', () => {
    check(make(tag, ['18:00', '09:00']), { sent: ['18:00', '09:00'], shown: ['18:00', '09:00'], error: REFUSED })
    document.body.innerHTML = ''
    const made = make(tag, OLD, 'time', '<datalist id="quick"><option value="22:00/06:00">Night</option></datalist>')
    made.el.querySelector('input[type="time"]')!.setAttribute('list', 'quick')
    made.start.click()
    ;[...document.querySelectorAll('button')].find((button) => button.textContent === 'Night')!.click()
    check(made, { sent: NONE, shown: ['22:00', '06:00'], error: REFUSED })
    expect(natives(made).map((native) => native.value)).toEqual(OLD)
  })

  it('a reset of the form drops the refused pair', async () => {
    const made = make(tag)
    both(made, ['18:00', '09:00'], 'Tab')
    made.form.reset()
    await vi.waitFor(() => expect(made.shown()).toEqual(OLD))
    check(made, { sent: OLD })
  })

  it('has its own texts in the language of the page', () => {
    const made = make(`${tag} data-ispa-texts='{"ispa.timepicker.end_before_start": "Sai"}'`)
    both(made, ['18:00', '09:00'], 'Tab')
    expect(made.error()).toBe('Sai')
    expect(made.end.getAttribute('aria-describedby')).toBe(made.el.querySelector('[data-part="error"]')!.id)
  })
})

describe('the two options', () => {
  it('draw nothing when neither is set, and give the markup back when one is', () => {
    const plain = make()
    expect(plain.el.querySelector('[data-part="hint"], [data-part="error"]')).toBeNull()
    for (const tag of Object.values(MODES)) {
      const made = make(tag)
      const el = made.el
      el.remove()
      expect(el.querySelector('[data-part="hint"], [data-part="error"]')).toBeNull()
      expect(el.className).toBe('ispa-picker ispa-picker--base ispa-picker--h-base')
    }
  })

  it('keep the height of the field when the reason stands under it, on the tag and on the field', () => {
    document.body.innerHTML = '<ispa-picker class="ispa-picker ispa-picker--h-base" auto-swap="false"><span class="ispa-picker__field ispa-picker__field--h-base"><input type="time"><input type="time"></span></ispa-picker>'
    const el = document.querySelector('ispa-picker')!
    const field = el.querySelector('span')!
    expect([el.className, field.className]).toEqual(['ispa-picker ispa-picker--noted-base', 'ispa-picker__field ispa-picker__field--noted-base'])
    el.remove()
    expect([el.className, field.className]).toEqual(['ispa-picker ispa-picker--h-base', 'ispa-picker__field ispa-picker__field--h-base'])
  })

  it('are read again when the page changes them', () => {
    const made = make('', ['18:00', '09:00'])
    made.el.setAttribute('auto-swap', 'false')
    expect(made.error()).toBe(REFUSED)
    made.el.removeAttribute('auto-swap')
    made.el.setAttribute('allow-overnight', '')
    expect(made.error()).toBe('')
    expect(made.hint()).toBe(NEXT_DAY)
  })

  it('do not change a range of dates', () => {
    const made = make('auto-swap="false" allow-overnight', ['2030-03-01', '2030-03-31'], 'date')
    both(made, ['2030-06-30', '2030-06-01'], 'Tab')
    check(made, { sent: ['2030-06-01', '2030-06-30'] })
  })
})

// A modal dialog that a script opens over the open panel is the layer on top: one Escape is for it alone.
describe('Escape under a dialog', () => {
  const panel = (made: Made) => made.el.querySelector('[role="dialog"]')

  it('leaves the panel of the picker open, and closes it at the next Escape', () => {
    const made = make()
    made.start.focus()
    made.start.click()
    const dialog = document.body.appendChild(document.createElement('dialog'))
    dialog.setAttribute('open', '')
    const inside = dialog.appendChild(document.createElement('button'))
    inside.focus()
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    inside.dispatchEvent(escape)
    expect(panel(made)).not.toBeNull()
    expect(escape.defaultPrevented).toBe(false)
    dialog.remove()
    made.start.focus()
    key(made.start, 'Escape')
    expect(panel(made)).toBeNull()
  })
})
