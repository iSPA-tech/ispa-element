import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { onEscape, openLayer } from '../src/layers.ts'
import { flush, mount } from './alpine.ts'

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

const html = `
<div x-data="ispaLightbox()" data-counter-label="{n} of {total}">
  <a href="/a-full.jpg" data-part="thumbnail" data-caption="Sunrise" @click="openFrom($event, 0)"><img src="/a.jpg" alt="Sunrise over the bay"></a>
  <a href="/b-full.jpg" data-part="thumbnail" @click="openFrom($event, 1)"><img src="/b.jpg" alt="A quiet street"></a>
  <a href="/c-full.jpg" data-part="thumbnail" @click="openFrom($event, 2)"><img src="/c.jpg" alt="Market stall"></a>
  <dialog data-part="dialog" x-bind:aria-label="name" @cancel="onCancel($event)" @keydown="key($event)">
    <img data-part="image" x-bind:src="src" x-bind:alt="alt">
    <p data-part="caption" x-text="caption"></p>
    <p data-part="counter" x-text="counter"></p>
    <button data-part="zoom" type="button" @click="toggleZoom()" x-bind:aria-pressed="zoom > 1">Zoom</button>
  </dialog>
</div>`

const dialog = (host: HTMLElement) => host.querySelector('dialog')!
const thumb = (host: HTMLElement, i: number) => host.querySelectorAll<HTMLAnchorElement>('[data-part="thumbnail"]')[i]!

describe('ispaLightbox', () => {
  it('the full image has no src until a thumbnail opens it, then shows that picture', async () => {
    const host = await mount(html)
    expect(host.querySelector('[data-part="image"]')!.getAttribute('src')).toBeNull()
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    thumb(host, 1).dispatchEvent(click)
    await flush()
    expect(click.defaultPrevented).toBe(true)
    expect(dialog(host).hasAttribute('open')).toBe(true)
    expect(host.querySelector('[data-part="image"]')!.getAttribute('src')).toBe('/b-full.jpg')
    expect(host.querySelector('[data-part="counter"]')!.textContent).toBe('2 of 3')
    expect(dialog(host).getAttribute('aria-label')).toBe('A quiet street')
  })

  it('ArrowRight and ArrowLeft wrap and the caption follows', async () => {
    const host = await mount(html)
    thumb(host, 2).click()
    await flush()
    dialog(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flush()
    expect(host.querySelector('[data-part="image"]')!.getAttribute('src')).toBe('/a-full.jpg')
    expect(host.querySelector('[data-part="caption"]')!.textContent).toBe('Sunrise')
    dialog(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await flush()
    expect(host.querySelector('[data-part="image"]')!.getAttribute('src')).toBe('/c-full.jpg')
  })

  it('Escape closes, unlocks the page and returns focus to the thumbnail', async () => {
    const host = await mount(html)
    thumb(host, 1).focus()
    thumb(host, 1).click()
    await flush()
    expect(document.body.style.overflow).toBe('hidden')
    dialog(host).dispatchEvent(new Event('cancel', { cancelable: true }))
    await flush()
    expect(dialog(host).hasAttribute('open')).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(thumb(host, 1))
  })

  it('zoom toggles aria-pressed from the button and from + and -', async () => {
    const host = await mount(html)
    thumb(host, 0).click()
    await flush()
    const zoom = host.querySelector('[data-part="zoom"]')!
    expect(zoom.getAttribute('aria-pressed')).toBe('false')
    zoom.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flush()
    expect(zoom.getAttribute('aria-pressed')).toBe('true')
    dialog(host).dispatchEvent(new KeyboardEvent('keydown', { key: '-', bubbles: true }))
    await flush()
    expect(zoom.getAttribute('aria-pressed')).toBe('false')
  })

  it('Escape closes it and not the layer under it', async () => {
    const host = await mount(html)
    const under = document.createElement('div')
    const closeUnder = vi.fn()
    const leave = openLayer(under)
    const stop = onEscape(under, closeUnder)
    thumb(host, 0).click()
    await flush()
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    escape()
    await flush()
    expect(dialog(host).hasAttribute('open')).toBe(false)
    expect(closeUnder).not.toHaveBeenCalled()
    escape()
    expect(closeUnder).toHaveBeenCalledOnce()
    stop()
    leave()
  })

  it('leaves a click with a modifier key to the link', async () => {
    const host = await mount(html)
    host.addEventListener('click', (event) => {
      expect(event.defaultPrevented).toBe(false)
      event.preventDefault()
    })
    thumb(host, 0).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))
    await flush()
    expect(dialog(host).hasAttribute('open')).toBe(false)
  })
})
