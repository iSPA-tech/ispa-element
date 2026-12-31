// @vitest-environment jsdom
import Alpine from 'alpinejs'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { IspaAlpine } from '../src/index.ts'

beforeAll(() => {
  Alpine.plugin(IspaAlpine as never)
  Alpine.start()
})
afterEach(() => void (document.body.innerHTML = ''))
const draw = async (html: string) => {
  document.body.innerHTML = html
  await vi.waitFor(() => expect(document.querySelector('[data-ready]')).toBeTruthy())
  await new Promise((done) => setTimeout(done))
}
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!

it('a text field counts, clears and asks for the search again', async () => {
  await draw(`<form><span x-data="ispaTextField({'limit':10,'search':true})" x-on:reset.document="readLater()"><input x-ref="input" value="ab👩‍👩‍👧" x-on:input="text = $event.target.value"><i x-text="count()"></i>
    <button type="button" x-on:click="clear($refs.input)"></button><b x-init="$el.dataset.ready = ''"></b></span></form>`)
  expect($('i').textContent).toBe('3 / 10')
  const search = vi.fn()
  document.addEventListener('search', (event) => search((event as CustomEvent).detail))
  $('button').click()
  await vi.waitFor(() => expect($('i').textContent).toBe('0 / 10'))
  expect(search).toHaveBeenCalledWith('')
  expect(document.activeElement).toBe($('input'))
  $<HTMLFormElement>('form').reset()
  await vi.waitFor(() => expect($('i').textContent).toBe('3 / 10'))
})

it('a tag leaves unless a listener prevents it, and hands the focus to the next one', async () => {
  const tag = (id: string) => `<span class="i-tag" id="${id}"><button data-part="close" x-data="ispaTag" x-on:click="close($event)"></button></span>`
  await draw(`<div x-data x-on:close="$event.target.id === 'kept' && $event.preventDefault()"><b x-init="$el.dataset.ready = ''"></b>${tag('kept')}${tag('first')}${tag('second')}</div>`)
  $('#kept button').click()
  $('#first button').focus()
  $('#first button').click()
  expect([...document.querySelectorAll('.i-tag')].map((el) => el.id)).toEqual(['kept', 'second'])
  expect(document.activeElement).toBe($('#second button'))
})

it('an avatar shows the letters for an image that fails', async () => {
  await draw(`<span x-data x-on:error="$el.dataset.told = ''"><b x-init="$el.dataset.ready = ''"></b><img x-data="ispaAvatar" x-on:error="failed($event)"><em hidden>AB</em></span>`)
  $('img').dispatchEvent(new Event('error'))
  expect([$('img').hidden, $('em').hidden, $('span').dataset.told]).toEqual([true, false, ''])
})

it('a new page size sends the form with the page of that size', async () => {
  await draw(`<form x-data="ispaPageSize({'param':'per_page','pages':{'10':5,'20':3}})" x-on:change="send()"><input type="hidden" name="page" value="1" x-ref="page"><select name="per_page"><option>10</option><option>20</option></select><b x-init="$el.dataset.ready = ''"></b></form>`)
  const form = $<HTMLFormElement>('form')
  form.requestSubmit = vi.fn()
  $<HTMLSelectElement>('select').value = '20'
  $('select').dispatchEvent(new Event('change', { bubbles: true }))
  expect(form.requestSubmit).toHaveBeenCalledOnce()
  expect($<HTMLInputElement>('input').value).toBe('3')
})

it('a mixed box is mixed until the user chooses, or for as long as the page manages it', async () => {
  await draw(`<div x-data><input id="own" type="checkbox" aria-checked="mixed" x-init="$ispaMixed($el)"><input id="page" type="checkbox" aria-checked="mixed" x-init="$ispaMixed($el, true)"><b x-init="$el.dataset.ready = ''"></b></div>`)
  const [own, page] = [$<HTMLInputElement>('#own'), $<HTMLInputElement>('#page')]
  expect([own.indeterminate, page.indeterminate]).toEqual([true, true])
  for (const box of [own, page]) box.dispatchEvent(new Event('change'))
  expect([own.indeterminate, own.hasAttribute('aria-checked'), page.indeterminate]).toEqual([false, false, true])
})
