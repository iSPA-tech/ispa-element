import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {} }))

afterEach(() => void (document.body.innerHTML = ''))
const button = (name: string) => [...document.querySelectorAll('button')].find((el) => (el.getAttribute('aria-label') ?? el.textContent) === name)!
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  document.activeElement!.dispatchEvent(event)
  return event
}

describe('ispa-popconfirm', () => {
  let sent: ReturnType<typeof vi.fn>
  let done: ReturnType<typeof vi.fn>
  const make = (tag = '') => {
    document.body.innerHTML = `<form><ispa-popconfirm question="Delete it?" ok-text="Delete" ${tag}><button name="delete" value="7">Remove</button></ispa-popconfirm></form>`
    sent = vi.fn((event: SubmitEvent) => (event.preventDefault(), (event.submitter as HTMLButtonElement | null)?.value))
    done = vi.fn()
    document.querySelector('form')!.addEventListener('submit', sent as unknown as EventListener)
    button('Remove').addEventListener('click', done as unknown as EventListener)
    return document.querySelector<HTMLElement>('ispa-popconfirm')!
  }
  const panel = () => document.querySelector<HTMLElement>('[role="dialog"]')

  it('draws the markup of `<template data-part>` for the question and the line under it, and names the panel by them', () => {
    const tag = make('description="Unused"')
    tag.insertAdjacentHTML('afterbegin', '<template data-part="title">Delete <b>3</b> posts?</template><template data-part="description"><em>For good.</em></template>')
    button('Remove').click()
    expect(document.getElementById(panel()!.getAttribute('aria-labelledby')!)!.innerHTML).toBe('Delete <b>3</b> posts?')
    expect(document.getElementById(panel()!.getAttribute('aria-describedby')!)!.innerHTML).toBe('<em>For good.</em>')
  })

  it('asks first, and OK lets the press of the button through', async () => {
    make('description="For good."')
    button('Remove').click()
    expect([sent, done].map((fn) => fn.mock.calls.length)).toEqual([0, 0])
    expect(document.getElementById(panel()!.getAttribute('aria-labelledby')!)!.textContent).toBe('Delete it?')
    expect(document.getElementById(panel()!.getAttribute('aria-describedby')!)!.textContent).toBe('For good.')
    expect(document.activeElement).toBe(button('Delete'))
    button('Delete').click()
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(1))
    expect(sent).toHaveReturnedWith('7')
    expect(done).toHaveBeenCalledTimes(1)
    expect(panel()).toBeNull()
  })

  it('does nothing on Cancel, Escape and a press outside', () => {
    const el = make()
    const cancelled = vi.fn()
    el.addEventListener('ispa:cancel', cancelled)
    button('Remove').click()
    button('Cancel').click()
    expect(cancelled).toHaveBeenCalledTimes(1)
    button('Remove').click()
    press('Tab')
    expect(document.activeElement).toBe(button('Cancel'))
    expect(press('Escape').defaultPrevented).toBe(true)
    expect([panel(), document.activeElement]).toEqual([null, button('Remove')])
    button('Remove').click()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(panel()).toBeNull()
    expect(sent).not.toHaveBeenCalled()
  })

  it('waits for the page, and stops the press when the page prevents it or its promise fails', async () => {
    const el = make('danger')
    let settle!: { resolve: () => void; reject: () => void }
    el.addEventListener('ispa:confirm', (event) => (event as CustomEvent).detail.wait(new Promise<void>((resolve, reject) => (settle = { resolve, reject }))))
    button('Remove').click()
    // A destructive question starts on Cancel, so a second Enter does not delete.
    expect(document.activeElement).toBe(button('Cancel'))
    button('Delete').click()
    expect(button('Delete').getAttribute('aria-busy')).toBe('true')
    expect(button('Cancel').disabled).toBe(true)
    panel()!.focus()
    settle.reject()
    // A rejection is not an answer: the panel stays, OK is ready again and has the focus, and the press went nowhere.
    await vi.waitFor(() => expect(button('Delete').getAttribute('aria-busy')).toBeNull())
    expect(panel()).not.toBeNull()
    expect([button('Delete').getAttribute('aria-disabled'), button('Delete').querySelector('span'), button('Cancel').disabled]).toEqual([null, null, false])
    expect(document.activeElement).toBe(button('Cancel'))
    expect([sent, done].map((fn) => fn.mock.calls.length)).toEqual([0, 0])
    button('Delete').click()
    expect(button('Delete').getAttribute('aria-busy')).toBe('true')
    settle.resolve()
    await vi.waitFor(() => expect(done).toHaveBeenCalledTimes(1))
    expect(panel()).toBeNull()

    // An answer that comes after the panel was closed and opened again is not for the new panel.
    for (const how of ['resolve', 'reject'] as const) {
      done.mockClear()
      button('Remove').click()
      button('Delete').click()
      const late = settle
      press('Escape')
      button('Remove').click()
      const second = panel()!
      second.focus()
      late[how]()
      await new Promise((resolve) => setTimeout(resolve))
      expect([panel(), document.activeElement]).toEqual([second, second])
      expect(button('Delete').getAttribute('aria-busy')).toBeNull()
      expect(done).not.toHaveBeenCalled()
      press('Escape')
    }

    const other = make()
    other.addEventListener('ispa:confirm', (event) => event.preventDefault())
    button('Remove').click()
    button('Delete').click()
    await vi.waitFor(() => expect(panel()).toBeNull())
    expect(done).not.toHaveBeenCalled()
  })

  it('asks nothing while it is disabled', () => {
    make('disabled')
    button('Remove').click()
    expect(done).toHaveBeenCalledTimes(1)
  })
})

describe('ispa-lightbox', () => {
  const thumb = (n: number, caption = '') => `<a class="ispa-lightbox__thumbnail" href="https://x.test/${n}.jpg" ${caption && `data-caption="${caption}"`}><img src="${n}s.jpg" alt="Picture ${n}"></a>`
  beforeEach(() => void (document.body.innerHTML = `<ispa-lightbox class="ispa-lightbox">${thumb(1, 'First')}${thumb(2)}${thumb(3)}</ispa-lightbox>`))
  const el = () => document.querySelector('ispa-lightbox')!
  const links = () => [...document.querySelectorAll('a')]
  const dialog = () => document.querySelector('dialog')!
  const state = () => [dialog().getAttribute('aria-label'), dialog().querySelector('[data-part="counter"]')!.textContent, dialog().querySelector<HTMLImageElement>('[data-part="stage"] img')!.src]

  it('opens the picture of the link, and goes round with the keys and the buttons', () => {
    const heard = vi.fn()
    for (const name of ['open', 'close']) el().addEventListener(`ispa:${name}`, () => heard(name))
    links()[0]!.click()
    expect(dialog().hasAttribute('open')).toBe(true)
    expect(state()).toEqual(['First', '1 of 3', 'https://x.test/1.jpg'])
    dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }))
    expect(state()).toEqual(['Picture 3', '3 of 3', 'https://x.test/3.jpg'])
    button('Next image').click()
    expect(state()[1]).toBe('1 of 3')
    button('Zoom').click()
    expect(button('Zoom').getAttribute('aria-pressed')).toBe('true')
    button('Next image').click()
    expect(button('Zoom').getAttribute('aria-pressed')).toBe('false')
    button('Close').click()
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(links()[0])
    expect(heard.mock.calls.flat()).toEqual(['open', 'close'])
  })

  it('leaves a press with a modifier key to the browser', () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true })
    // The browser would leave the page here.
    let prevented: boolean | undefined
    document.addEventListener('click', (e) => ((prevented = e.defaultPrevented), e.preventDefault()), { once: true })
    links()[0]!.dispatchEvent(event)
    expect(prevented).toBe(false)
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('over a modal, makes that one inert until it closes', async () => {
    const modal = Object.assign(document.createElement('ispa-dialog'), { innerHTML: '<dialog id="modal"></dialog>' })
    document.body.append(modal)
    const under = document.querySelector<HTMLDialogElement>('#modal')!
    under.append(el())
    under.showModal()
    await new Promise((resolve) => setTimeout(resolve))
    links()[0]!.click()
    await new Promise((resolve) => setTimeout(resolve))
    expect(under.hasAttribute('inert')).toBe(true)
    button('Close').click()
    expect(under.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(links()[0])
  })

  it('takes its dialog along when it goes', () => {
    links()[1]!.click()
    const tag = el()
    tag.remove()
    expect(tag.querySelector('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
  })
})

describe('ispa-timeline', () => {
  it('leaves every item lit without the motion switch', () => {
    document.body.innerHTML = '<ispa-timeline><ol class="ispa-timeline"><li class="ispa-timeline-item" data-state="lit"><span class="ispa-timeline-item__line"><span class="ispa-timeline-item__line-fill"></span></span><span class="ispa-timeline-item__dot"></span></li></ol></ispa-timeline>'
    expect(document.querySelector('li')!.dataset.state).toBe('lit')
  })
})
