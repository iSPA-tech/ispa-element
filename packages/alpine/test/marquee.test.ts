import { afterEach, describe, expect, it } from 'vitest'
import { mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = `<div class="group" x-data="ispaMarquee()" data-paused="false" data-pause="Pause" data-play="Play"><button type="button" aria-pressed="false" aria-label="Pause" @click="toggle()" :aria-pressed="paused" :aria-label="paused ? $root.dataset.play : $root.dataset.pause">Pause</button></div>`

describe('ispaMarquee', () => {
  it('toggles data-paused on the root, aria-pressed and the button name', async () => {
    const host = await mount(html)
    const root = host.firstElementChild as HTMLElement
    const button = host.querySelector('button')!
    button.click()
    await new Promise((r) => setTimeout(r, 40))
    expect(root.dataset.paused).toBe('true')
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(button.getAttribute('aria-label')).toBe('Play')
    button.click()
    await new Promise((r) => setTimeout(r, 40))
    expect(root.dataset.paused).toBe('false')
    expect(button.getAttribute('aria-label')).toBe('Pause')
  })
})
