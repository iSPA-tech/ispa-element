import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  localStorage.clear()
  document.body.innerHTML = ''
})

const html = (group = 'pm', labels = ['npm', 'pnpm', 'yarn']) => `
<div id="root-${group}" x-data='ispaCodeBlock({ group: "${group}", labels: ${JSON.stringify(labels)} })'>
  <div role="tablist">
    ${labels
      .map(
        (label, i) => `<button type="button" role="tab" data-part="tab"
      x-bind:aria-selected="index === ${i} ? 'true' : 'false'" x-bind:tabindex="index === ${i} ? 0 : -1"
      x-on:click="choose(${i})" x-on:keydown="key($event, ${i})" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}</button>`,
      )
      .join('')}
  </div>
  ${labels
    .map(
      (label, i) => `<div role="tabpanel" data-part="panel" class="${i === 0 ? '' : 'invisible'}"
    x-bind:class="{ invisible: index !== ${i} }" x-bind:aria-hidden="index === ${i} ? 'false' : 'true'" x-bind:inert="index !== ${i}">${label} code</div>`,
    )
    .join('')}
</div>`

const tabs = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLElement>('[role="tab"]'))
const selected = (host: HTMLElement) => tabs(host).map((t) => t.getAttribute('aria-selected'))
const hidden = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLElement>('[role="tabpanel"]')).map((p) => p.classList.contains('invisible'))

describe('ispaCodeBlock', () => {
  it('starts on the first tab', async () => {
    const host = await mount(html())
    expect(selected(host)).toEqual(['true', 'false', 'false'])
    expect(hidden(host)).toEqual([false, true, true])
  })

  it('a click chooses a tab and moves which panel is visible', async () => {
    const host = await mount(html())
    tabs(host)[2]!.click()
    await flush()
    expect(selected(host)).toEqual(['false', 'false', 'true'])
    expect(hidden(host)).toEqual([true, true, false])
    expect(host.querySelectorAll('[role="tabpanel"]')[2]!.getAttribute('aria-hidden')).toBe('false')
    expect(Array.from(host.querySelectorAll('[role="tabpanel"]')).map((p) => p.hasAttribute('inert'))).toEqual([true, true, false])
    expect(localStorage.getItem('ispa.code-block.pm')).toBe('yarn')
  })

  it('arrow keys, Home and End choose the tab and move the focus, and wrap', async () => {
    const host = await mount(html())
    const press = async (index: number, key: string) => {
      tabs(host)[index]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await flush()
    }
    await press(0, 'ArrowRight')
    expect(selected(host)).toEqual(['false', 'true', 'false'])
    expect(document.activeElement).toBe(tabs(host)[1])
    await press(1, 'End')
    expect(selected(host)).toEqual(['false', 'false', 'true'])
    await press(2, 'ArrowRight')
    expect(selected(host)).toEqual(['true', 'false', 'false'])
    await press(0, 'ArrowLeft')
    expect(selected(host)).toEqual(['false', 'false', 'true'])
    await press(2, 'Home')
    expect(selected(host)).toEqual(['true', 'false', 'false'])
  })

  it('restores the stored tab by label on load', async () => {
    localStorage.setItem('ispa.code-block.pm', 'pnpm')
    const host = await mount(html())
    expect(selected(host)).toEqual(['false', 'true', 'false'])
    expect(hidden(host)).toEqual([true, false, true])
  })

  it('follows another block of the group, by label', async () => {
    const a = await mount(html('pm'))
    const b = await mount(html('pm', ['yarn', 'npm']))
    tabs(a)[2]!.click()
    await flush()
    expect(selected(b)).toEqual(['true', 'false'])
    tabs(b)[1]!.click()
    await flush()
    expect(selected(a)).toEqual(['true', 'false', 'false'])
  })

  it('stops following when it is removed', async () => {
    const a = await mount(html('gone'))
    const b = await mount(html('gone'))
    a.remove()
    await flush()
    tabs(b)[1]!.click()
    await flush()
    expect(selected(b)).toEqual(['false', 'true', 'false'])
  })
})
