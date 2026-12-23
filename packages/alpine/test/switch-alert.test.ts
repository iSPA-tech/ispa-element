import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { mount, flush } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ispaSwitch', () => {
  const markup = (config: string, disabled = '') => `
    <div x-data="ispaSwitch(${config})">
      <button type="button" role="switch" aria-checked="false" ${disabled}>
        <span data-part="track" class="absolute bg-border-strong" data-class-on="bg-success" data-class-off="bg-border-strong"></span>
        <span data-part="knob" class="absolute" data-class-on="translate-x-5 rtl:-translate-x-5" data-class-off=""></span>
      </button>
      <label class="text-ink-muted" data-class-on="text-ink" data-class-off="text-ink-muted" data-text-on="On" data-text-off="Off">Off</label>
    </div>`

  it('toggles state, classes and label text, and reports the change', async () => {
    const host = await mount(markup('{ value: false }'))
    const root = host.firstElementChild as HTMLElement
    const button = root.querySelector('button')!
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    button.click()
    await flush()
    expect(button.getAttribute('aria-checked')).toBe('true')
    expect(root.querySelector('[data-part="track"]')!.className).toBe('absolute bg-success')
    expect(root.querySelector('[data-part="knob"]')!.className).toBe('absolute translate-x-5 rtl:-translate-x-5')
    expect(root.querySelector('label')!.className).toBe('text-ink')
    expect(root.querySelector('label')!.textContent).toBe('On')

    button.click()
    await flush()
    expect(button.getAttribute('aria-checked')).toBe('false')
    expect(root.querySelector('[data-part="track"]')!.className).toBe('absolute bg-border-strong')
    expect(root.querySelector('label')!.textContent).toBe('Off')
    expect(changes).toEqual([true, false])
  })

  it('uses the given on and off values, and turns an unknown value into off', async () => {
    const host = await mount(markup("{ value: 'maybe', on: 'yes', off: 'no' }"))
    const root = host.firstElementChild as HTMLElement
    expect((Alpine.$data(root) as { value: string }).value).toBe('no')
    root.querySelector('button')!.click()
    await flush()
    expect((Alpine.$data(root) as { value: string }).value).toBe('yes')
  })

  it('keeps the posted value in step, for a click and for a change from the page', async () => {
    const host = await mount(markup('{ value: false }').replace('<button', '<input type="hidden" name="notify" value="0" data-part="input" data-on="1" data-off="0"><button'))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    root.querySelector('button')!.click()
    await flush()
    expect(input.value).toBe('1')
    ;(Alpine.$data(root) as { value: boolean }).value = false
    await flush()
    expect(input.value).toBe('0')
  })

  it('does nothing while disabled', async () => {
    const host = await mount(markup('{ value: false }', 'disabled'))
    const root = host.firstElementChild as HTMLElement
    root.querySelector('button')!.click()
    await flush()
    expect((Alpine.$data(root) as { value: boolean }).value).toBe(false)
  })
})

describe('ispaAlert', () => {
  it('hides on dismiss and reports it', async () => {
    const host = await mount(`
      <div x-data="ispaAlert()" x-show="visible" role="status">
        Saved <button type="button" x-on:click="close()">Dismiss</button>
      </div>`)
    const root = host.firstElementChild as HTMLElement
    let closed = 0
    root.addEventListener('close', () => closed++)
    expect(root.style.display).toBe('')
    root.querySelector('button')!.click()
    await flush()
    expect(root.style.display).toBe('none')
    expect(closed).toBe(1)
  })
})
