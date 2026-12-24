import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ILightbox } from '../src'

// jsdom has no modal dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
})
const errors = vi.spyOn(console, 'error')
beforeEach(() => void errors.mockClear())
afterEach(() => {
  cleanup()
  expect(errors).not.toHaveBeenCalled()
})

const items = [
  { src: '/a.jpg', alt: 'First', caption: 'Morning' },
  { src: '/b.jpg', alt: 'Second' },
  { src: '/c.jpg', alt: 'Third' },
]
const thumbs = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-part="thumbnail"]')]
const dialog = () => document.querySelector('dialog')
const counter = () => document.querySelector('[data-part="counter"]')?.textContent
const image = () => document.querySelector<HTMLImageElement>('[data-part="image"]')!
const key = (name: string) => fireEvent.keyDown(dialog()!, { key: name })

describe('ILightbox', () => {
  it('opens from a thumbnail, moves and zooms with the keys, and gives the focus back', async () => {
    const onIndexChange = vi.fn()
    const onOpen = vi.fn()
    const onClose = vi.fn()
    render(<StrictMode><ILightbox items={items} onIndexChange={onIndexChange} onOpen={onOpen} onClose={onClose} /></StrictMode>)
    expect(dialog()).toBeNull()
    expect(thumbs()[1]!.getAttribute('href')).toBe('/b.jpg')
    expect(fireEvent.click(thumbs()[1]!)).toBe(false)
    expect(screen.getByRole('dialog', { name: 'Second' })).toBeTruthy()
    expect(counter()).toBe('2 of 3')
    key('ArrowRight')
    key('ArrowRight')
    expect(counter()).toBe('1 of 3')
    key('ArrowLeft')
    expect(counter()).toBe('3 of 3')
    key('+')
    expect(image().style.scale).toBe('2')
    key('ArrowRight')
    expect(image().style.scale).toBe('1')
    key('=')
    key('-')
    expect(screen.getByRole('button', { name: 'Zoom' }).getAttribute('aria-pressed')).toBe('false')
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Close' })))
    expect(dialog()!.open).toBe(false)
    expect(document.activeElement).toBe(thumbs()[1])
    expect(onIndexChange.mock.calls.map(([at]) => at)).toEqual([1, 2, 0, 2, 0, null])
    expect([onOpen.mock.calls.length, onClose.mock.calls.length]).toEqual([1, 1])
  })

  it('leaves a click with a modifier key to the browser', () => {
    render(<ILightbox items={items} />)
    expect(fireEvent.click(thumbs()[0]!, { ctrlKey: true })).toBe(true)
    expect(dialog()).toBeNull()
  })

  it('swipes to the next picture without zooming, and a tap zooms', () => {
    function Page() {
      const [index, setIndex] = useState<number | null>(0)
      return <ILightbox items={items} index={index} onIndexChange={setIndex} />
    }
    render(<Page />)
    const stage = () => document.querySelector('[data-part="stage"]')!
    fireEvent.pointerDown(stage(), { clientX: 200, clientY: 0 })
    fireEvent.pointerUp(stage(), { clientX: 20, clientY: 0 })
    fireEvent.click(image())
    expect([counter(), image().style.scale]).toEqual(['2 of 3', '1'])
    fireEvent.click(image())
    expect(image().style.scale).toBe('2')
  })

  it('follows a controlled index and closes when the picture leaves the list', async () => {
    const onIndexChange = vi.fn()
    const view = render(<ILightbox items={items} index={2} onIndexChange={onIndexChange} />)
    expect(counter()).toBe('3 of 3')
    key('ArrowRight')
    expect(counter()).toBe('3 of 3')
    expect(onIndexChange).toHaveBeenLastCalledWith(0)
    await act(async () => view.rerender(<ILightbox items={items.slice(0, 1)} index={2} onIndexChange={onIndexChange} />))
    expect(onIndexChange).toHaveBeenLastCalledWith(null)
    expect(dialog()!.open).toBe(false)
  })

  it('draws an unknown number of columns as three', () => {
    render(<ILightbox items={items} columns={9} />)
    expect(document.querySelector('[data-part="grid"]')!.className).toContain('ispa-lightbox__grid--cols-3')
  })
})
