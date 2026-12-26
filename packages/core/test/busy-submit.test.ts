import { afterEach, describe, expect, it, vi } from 'vitest'
import { guardBusySubmit } from '../src/index.ts'
import { busySubmitCases } from './busy-submit-cases.ts'

describe('guardBusySubmit', () => {
  let release = () => {}
  afterEach(() => release())
  busySubmitCases(() => void (release = guardBusySubmit(document)))
})

describe('guardBusySubmit on a root', () => {
  const markup = '<form><button type="submit" aria-busy="true">Save</button></form>'
  const sends = (root: ParentNode) => {
    const heard = vi.fn((event: Event) => event.preventDefault())
    const form = root.querySelector('form')!
    form.addEventListener('submit', heard, { once: true })
    form.requestSubmit()
    form.removeEventListener('submit', heard)
    return heard.mock.calls.length > 0
  }
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('adds one set of listeners, and takes it away with the last caller', () => {
    document.body.innerHTML = markup
    const added = vi.spyOn(document, 'addEventListener')
    const first = guardBusySubmit(document)
    // Any node of the page stands for the page, also one that is not on it yet.
    const second = guardBusySubmit(document.querySelector('button')!)
    const third = guardBusySubmit(document.createElement('button'))
    expect(added.mock.calls.map(([type]) => type)).toEqual(['click', 'submit'])
    first()
    first()
    third()
    expect(sends(document)).toBe(false)
    second()
    expect(sends(document)).toBe(true)
  })

  it('works in a shadow root, whose submit events do not reach the document', () => {
    const host = document.body.appendChild(document.createElement('div'))
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML = markup
    const release = guardBusySubmit(shadow.querySelector('button')!)
    expect(sends(shadow)).toBe(false)
    release()
    expect(sends(shadow)).toBe(true)
  })
})
