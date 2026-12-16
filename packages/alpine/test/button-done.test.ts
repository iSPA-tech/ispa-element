import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

const html = (state = '', doneFor = 0) => `
<button type="button" class="base bg-primary text-on-primary" ${state} x-data='ispaButtonDone({ look: "bg-primary text-on-primary", doneLook: "bg-success text-white", doneFor: ${doneFor} })' x-on:click="show()">
  <span data-part="icon-slot"><span data-part="icon" x-bind:hidden="done">i</span><svg data-part="done-icon" hidden x-bind:hidden="!done"></svg></span>
  Save<span data-part="done-text" hidden x-bind:hidden="!done">Done</span>
</button>`

const button = (host: HTMLElement) => host.querySelector('button')!
const part = (host: HTMLElement, name: string) => host.querySelector<HTMLElement>(`[data-part="${name}"]`)!

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ispaButtonDone', () => {
  it('starts idle and show() swaps the icon, the look, data-state and the hidden text', async () => {
    const host = await mount(html())
    expect(part(host, 'done-icon').hasAttribute('hidden')).toBe(true)
    expect(button(host).dataset.state).toBeUndefined()
    button(host).click()
    await flush()
    expect(button(host).dataset.state).toBe('done')
    expect(part(host, 'done-icon').hasAttribute('hidden')).toBe(false)
    expect(part(host, 'icon').hasAttribute('hidden')).toBe(true)
    expect(part(host, 'done-text').hasAttribute('hidden')).toBe(false)
    expect(button(host).classList.contains('bg-success')).toBe(true)
    expect(button(host).classList.contains('bg-primary')).toBe(false)
    // Classes that are not part of the look stay.
    expect(button(host).classList.contains('base')).toBe(true)
  })

  it('takes the server state: a button written done stays done and goes back to the look when cleared', async () => {
    const host = await mount(html('data-state="done"'))
    expect(part(host, 'done-icon').hasAttribute('hidden')).toBe(false)
    expect(part(host, 'icon').hasAttribute('hidden')).toBe(true)
  })

  it('raises ispa-button-done with the state on each change', async () => {
    const host = await mount(html())
    const seen: boolean[] = []
    button(host).addEventListener('ispa-button-done', (event) => seen.push((event as CustomEvent).detail.done))
    button(host).click()
    await flush()
    const data = Alpine.$data(button(host)) as { clear: () => void }
    data.clear()
    await flush()
    expect(seen).toEqual([true, false])
    expect(button(host).classList.contains('bg-primary')).toBe(true)
    expect(button(host).classList.contains('bg-success')).toBe(false)
    expect(button(host).dataset.state).toBeUndefined()
  })

  it('clears itself after doneFor, a second show() waits again', async () => {
    const host = await mount(html('', 150))
    button(host).click()
    await flush()
    expect(button(host).dataset.state).toBe('done')
    await new Promise((resolve) => setTimeout(resolve, 200))
    await flush()
    expect(button(host).dataset.state).toBeUndefined()
    expect(part(host, 'done-icon').hasAttribute('hidden')).toBe(true)
    button(host).click()
    await flush()
    expect(button(host).dataset.state).toBe('done')
  })
})
