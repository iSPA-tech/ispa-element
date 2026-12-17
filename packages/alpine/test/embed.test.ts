import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = `
<div x-data="ispaEmbed()" data-frame-src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1" data-title="Film" data-allow="autoplay; fullscreen" data-frame-class="absolute inset-0 size-full border-0">
  <div data-part="box" data-state="facade"><a href="https://youtu.be/dQw4w9WgXcQ" data-part="facade" x-on:click="play($event)">Play video: Film</a></div>
</div>`

describe('ispaEmbed', () => {
  it('turns the facade link into a button once the page runs', async () => {
    const host = await mount(html)
    expect(host.querySelector('[data-part="facade"]')!.getAttribute('role')).toBe('button')
  })

  it('a click puts the iframe in the same box, with its title, and moves the focus into it', async () => {
    const host = await mount(html)
    const box = host.querySelector('[data-part="box"]')!
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    host.querySelector('[data-part="facade"]')!.dispatchEvent(click)
    await flush()
    const frame = host.querySelector('iframe')!
    expect(click.defaultPrevented).toBe(true)
    expect(host.querySelector('[data-part="box"]')).toBe(box)
    expect(frame.parentElement).toBe(box)
    expect(host.querySelector('[data-part="facade"]')).toBeNull()
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    expect(frame.title).toBe('Film')
    expect(frame.getAttribute('allow')).toBe('autoplay; fullscreen')
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin')
    expect(frame.hasAttribute('allowfullscreen')).toBe(true)
    expect(frame.className).toBe('absolute inset-0 size-full border-0')
    expect((box as HTMLElement).dataset.state).toBe('loaded')
    expect(document.activeElement).toBe(frame)
  })

  it('Space on the facade acts as a press', async () => {
    const host = await mount(html)
    host.querySelector('[data-part="facade"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    await flush()
    expect(host.querySelector('iframe')).not.toBeNull()
  })
})
