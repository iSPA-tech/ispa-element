import { afterEach, describe, expect, it, vi } from 'vitest'
import { busySubmitCases } from '../../core/test/busy-submit-cases.ts'
import '../src/index.ts'

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
afterEach(() => void (document.body.innerHTML = ''))

it('a pagination button with aria-disabled does nothing', () => {
  document.body.innerHTML = '<nav class="ispa-pagination"><button type="button" aria-disabled="true">Previous</button><button type="button">Next</button></nav>'
  const pressed = vi.fn()
  $('nav').addEventListener('click', (event) => pressed((event.target as Element).textContent))
  for (const button of document.querySelectorAll('button')) button.click()
  expect(pressed.mock.calls).toEqual([['Next']])
})

describe('dismissing', () => {
  const tag = (name: string) => `<span class="ispa-tag" id="${name}">${name}<button type="button" class="ispa-tag__close" aria-label="Close"></button></span>`

  it('takes the tag away and tells the page', () => {
    document.body.innerHTML = `<div id="list">${tag('one')}${tag('two')}</div>`
    const heard = vi.fn((event: Event) => (event.target as Element).id)
    $('#list').addEventListener('ispa:dismiss', heard)
    $('#one button').click()
    expect(heard).toHaveReturnedWith('one')
    expect($('#list').textContent).toBe('two')
  })

  it('leaves it when the page prevents the event', () => {
    document.body.innerHTML = tag('one')
    $('#one').addEventListener('ispa:dismiss', (event) => event.preventDefault())
    $('#one button').click()
    expect($('#one')).not.toBeNull()
  })

  it('gives the focus to the one beside it, and only when the button had it', () => {
    document.body.innerHTML = tag('one') + tag('two') + tag('three')
    $('#two button').focus()
    $('#two button').click()
    expect(document.activeElement).toBe($('#three button'))
    $('#three button').click()
    expect(document.activeElement).toBe($('#one button'))
    $('#one button').blur()
    document.body.insertAdjacentHTML('beforeend', tag('four'))
    $('#one button').click()
    expect(document.activeElement).toBe(document.body)
  })

  it('works for an alert and a badge too', () => {
    document.body.innerHTML = '<div class="ispa-alert"><button class="ispa-alert__dismiss"></button></div><span class="ispa-badge"><button class="ispa-badge__remove"></button></span>'
    $('.ispa-alert button').click()
    $('.ispa-badge button').click()
    expect(document.body.innerHTML).toBe('')
  })
})

describe('an inactive button', () => {
  it('does nothing while it is busy or aria-disabled, whoever listens', () => {
    document.body.innerHTML = '<form><button class="ispa-button" id="b"><span>Save</span></button></form>'
    const [clicked, sent] = [vi.fn(), vi.fn((event: Event) => event.preventDefault())]
    $('#b').addEventListener('click', clicked)
    $('form').addEventListener('submit', sent)
    for (const name of ['aria-busy', 'aria-disabled']) {
      $('#b').setAttribute(name, 'true')
      $('#b span').click()
      expect(clicked).not.toHaveBeenCalled()
      expect(sent).not.toHaveBeenCalled()
      $('#b').removeAttribute(name)
    }
    $('#b span').click()
    expect(clicked).toHaveBeenCalledOnce()
    expect(sent).toHaveBeenCalledOnce()
  })
})

describe('the form of a loading submit button', () => busySubmitCases(() => {}))

describe('the buttons in a field', () => {
  const field = (attrs: string, rest: string) => (document.body.innerHTML = `<span class="ispa-input"><span class="ispa-input__field"><input class="ispa-input__input" ${attrs}>${rest}</span></span>`)

  it('clear the field as a person would', () => {
    field('value="An" maxlength="60"', '<button type="button" class="ispa-input__clear"></button><span class="ispa-input__count">2 / 60</span>')
    const input = $<HTMLInputElement>('input')
    const heard: string[] = []
    for (const type of ['input', 'change']) input.addEventListener(type, () => heard.push(type))
    $('button').click()
    expect(input.value).toBe('')
    expect(heard).toEqual(['input', 'change'])
    expect(document.activeElement).toBe(input)
    expect($('.ispa-input__count').textContent).toBe('0 / 60')
  })

  it('show and hide a password, and keep the caret', () => {
    field('type="password" value="secret"', '<button type="button" class="ispa-input__visibility" aria-pressed="false"></button>')
    const input = $<HTMLInputElement>('input')
    input.focus()
    input.setSelectionRange(2, 4)
    $('button').click()
    expect([input.type, $('button').getAttribute('aria-pressed'), input.selectionStart, input.selectionEnd]).toEqual(['text', 'true', 2, 4])
    expect(document.activeElement).toBe(input)
    // Pressed with the keyboard, the button keeps the focus.
    $('button').focus()
    $('button').click()
    expect([input.type, $('button').getAttribute('aria-pressed')]).toEqual(['password', 'false'])
    expect(document.activeElement).toBe($('button'))
  })

  it('do not take the focus from the field on a press', () => {
    field('', '<button type="button" class="ispa-input__clear"></button>')
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    $('button').dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('count characters as a reader does', () => {
    field('', '<span class="ispa-input__count">0</span>')
    const input = $<HTMLInputElement>('input')
    input.value = 'Chào 👨‍👩‍👧'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect($('.ispa-input__count').textContent).toBe('6')
  })
})

describe('the buttons of a number field', () => {
  const field = (attributes: string) =>
    `<span class="ispa-input-number"><button type="button" class="ispa-input-number__decrease"></button><input type="number" class="ispa-input-number__input" ${attributes}><button type="button" class="ispa-input-number__increase"></button></span>`

  it('step by the step of the input, stop at its limits, and tell the page', () => {
    document.body.innerHTML = field('value="4" min="0" max="10" step="5"')
    const heard = vi.fn()
    document.body.addEventListener('change', heard, { once: true })
    $('.ispa-input-number__increase').click()
    expect($<HTMLInputElement>('input').value).toBe('5')
    expect(heard).toHaveBeenCalledOnce()
    $('.ispa-input-number__increase').click()
    $('.ispa-input-number__increase').click()
    expect($<HTMLInputElement>('input').value).toBe('10')
    const silent = vi.fn()
    $('input').addEventListener('change', silent)
    $('.ispa-input-number__increase').click()
    expect(silent).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'readonly'])('do nothing on a %s field', (state) => {
    document.body.innerHTML = field(`value="4" ${state}`)
    $('.ispa-input-number__increase').click()
    expect($<HTMLInputElement>('input').value).toBe('4')
  })
})

describe('a toggle button', () => {
  const button = '<button type="button" class="ispa-toggle-button" aria-pressed="false">Like</button>'

  it('stays pressed, and says the state to come', () => {
    document.body.innerHTML = button
    const heard = vi.fn((event: Event) => (event as CustomEvent).detail)
    $('button').addEventListener('ispa:toggle', heard)
    $('button').click()
    expect($('button').getAttribute('aria-pressed')).toBe('true')
    $('button').click()
    expect($('button').getAttribute('aria-pressed')).toBe('false')
    expect(heard.mock.results.map((result) => result.value)).toEqual([true, false])
  })

  it('does not change when the page prevents it, or while it is busy', () => {
    document.body.innerHTML = button
    $('button').addEventListener('ispa:toggle', (event) => event.preventDefault(), { once: true })
    $('button').click()
    $('button').ariaBusy = 'true'
    $('button').click()
    expect($('button').getAttribute('aria-pressed')).toBe('false')
  })
})

describe('a text area', () => {
  it('counts what is typed', () => {
    document.body.innerHTML = '<span class="ispa-textarea"><textarea maxlength="20"></textarea><span class="ispa-textarea__count">0 / 20</span></span>'
    $<HTMLTextAreaElement>('textarea').value = 'chào 👋🏽'
    $('textarea').dispatchEvent(new Event('input', { bubbles: true }))
    expect($('.ispa-textarea__count').textContent).toBe('6 / 20')
  })
})
