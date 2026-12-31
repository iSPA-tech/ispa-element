import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import './dialog-polyfill.ts'
import { ispaCommandPalette } from '../src/command-palette.ts'
import { ispaDialog } from '../src/dialog.ts'
import { ispaLightbox } from '../src/lightbox.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaDialog', ispaDialog)
Alpine.data('ispaLightbox', ispaLightbox)
Alpine.data('ispaCommandPalette', ispaCommandPalette)

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

const send = async (name: string, detail: object) => {
  window.dispatchEvent(new CustomEvent(name, { detail }))
  await flush()
}
const byId = (id: string) => document.getElementById(id) as HTMLDialogElement
const modal = (id: string, body = '') => `
  <dialog id="${id}" x-data="ispaDialog()" x-on:cancel="onCancel($event)" x-on:ispa-dialog-open.window="onRequest($event, true)" x-on:ispa-dialog-close.window="onRequest($event, false)">
    <button type="button" id="in-${id}">Inside</button>${body}
  </dialog>`

describe('a dialog over a modal', () => {
  it('a lightbox makes the modal under it inert, and gives the focus back to the picture', async () => {
    await mount(modal('a', `<div x-data="ispaLightbox()"><a id="thumb" href="/full.jpg" data-part="thumbnail" @click="openFrom($event, 0)"><img alt=""></a><dialog id="box" data-part="dialog"><button id="shut" @click="close()">Close</button></dialog></div>`))
    await send('ispa-dialog-open', { id: 'a' })
    byId('thumb').click()
    await flush()
    expect(byId('box').hasAttribute('open')).toBe(true)
    expect(byId('a').hasAttribute('inert')).toBe(true)
    byId('shut').click()
    await flush()
    expect(byId('a').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(byId('thumb'))
  })

  it('a command palette does the same, also when it leaves the page while it is open', async () => {
    await mount(`${modal('a')}<div id="root" x-data="ispaCommandPalette({ hotkey: '' })" x-on:ispa-command-palette.window="toggle($event.detail)"><dialog id="palette" data-part="dialog"><input data-part="input"></dialog></div>`)
    await send('ispa-dialog-open', { id: 'a' })
    byId('in-a').focus()
    await send('ispa-command-palette', { open: true })
    expect(byId('a').hasAttribute('inert')).toBe(true)
    await send('ispa-command-palette', { open: false })
    expect(byId('a').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(byId('in-a'))
    await send('ispa-command-palette', { open: true })
    expect(byId('a').hasAttribute('inert')).toBe(true)
    byId('root').remove()
    await flush()
    expect(byId('a').hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(byId('in-a'))
  })

  it('a modal that the browser closed under another one and that the page keeps open lies on top again: Escape is for it', async () => {
    await mount(modal('a') + modal('b'))
    await send('ispa-dialog-open', { id: 'a' })
    await send('ispa-dialog-open', { id: 'b' })
    const asked: string[] = []
    document.addEventListener('ispa-cancel', (event) => {
      event.preventDefault()
      asked.push((event.target as Element).id)
    })
    byId('a').close()
    byId('a').dispatchEvent(new Event('close'))
    await flush()
    expect(byId('a').hasAttribute('open')).toBe(true)
    expect([byId('a').hasAttribute('inert'), byId('b').hasAttribute('inert')]).toEqual([false, true])
    asked.length = 0
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(asked).toEqual(['a'])
  })
})

describe('a dialog that the server rendered open', () => {
  const page = (fields: string) => mount(`<dialog id="a" open x-data="ispaDialog()"><button type="button">Close</button>${fields}</dialog>`)

  it('begins at the first field that was refused, and passes over one that cannot take the focus', async () => {
    await page('<input id="name"><input type="hidden" aria-invalid="true"><input id="code" aria-invalid="true"><input id="price" aria-invalid="true">')
    expect(document.activeElement).toBe(byId('code'))
  })

  it('goes to the control inside a refused group: the chosen one, or else the first that can be used', async () => {
    const group = (checked: string) => `<div role="radiogroup" aria-invalid="true"><input type="radio" name="g" id="off" disabled><input type="radio" name="g" id="one"><input type="radio" name="g" id="two" ${checked}></div><input id="later" aria-invalid="true">`
    await mount(modal('a', group('')).replace('<dialog', '<dialog open'))
    expect(document.activeElement).toBe(byId('one'))
    document.body.innerHTML = ''
    await mount(modal('b', group('checked')).replace('<dialog', '<dialog open'))
    expect(document.activeElement).toBe(byId('two'))
  })

  it('leaves the focus to the page when no field was refused or a field asks for it', async () => {
    await page('<input id="name">')
    expect(document.activeElement).not.toBe(byId('name'))
    document.body.innerHTML = ''
    await page('<input id="name" autofocus><input id="code" aria-invalid="true">')
    expect(document.activeElement).not.toBe(byId('code'))
  })
})
