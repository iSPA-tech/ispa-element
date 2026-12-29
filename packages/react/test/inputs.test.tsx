import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IRate, ISegmented, ISlider, ISwitch, type IRateProps } from '../src'

let errors: unknown[][] = []
const spy = () => vi.spyOn(console, 'error').mockImplementation((...args) => void errors.push(args))
spy()
afterEach(() => {
  cleanup()
  // No act() warnings, and no warnings of React.
  expect(errors).toEqual([])
  errors = []
  vi.restoreAllMocks()
  spy()
})

const star = (n: number) => document.querySelector<HTMLElement>(`[data-star="${n}"]`)!
const fills = () => [...document.querySelectorAll<HTMLElement>('[data-star]')].map((el) => el.dataset.fill)

describe('IRate', () => {
  const Held = (props: IRateProps) => {
    const [value, setValue] = useState(props.value ?? 0)
    return <IRate {...props} value={value} onChange={(next) => (setValue(next), props.onChange?.(next))} aria-label="Score" />
  }

  it('is a slider with its name and value, and steps with the keys inside its range', () => {
    const onChange = vi.fn()
    render(<StrictMode><Held value={4} onChange={onChange} /></StrictMode>)
    const slider = screen.getByRole('slider', { name: 'Score' })
    expect(slider.getAttribute('aria-valuetext')).toBe('4 of 5 stars')
    expect(slider.getAttribute('tabindex')).toBe('0')
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End']) fireEvent.keyDown(slider, { key })
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([5, 4, 0, 5])
  })

  it('clears on the same star only with allowClear, and takes half stars', () => {
    const onChange = vi.fn()
    const { unmount } = render(<Held value={2} onChange={onChange} />)
    fireEvent.click(star(2))
    expect(onChange).toHaveBeenLastCalledWith(0)
    unmount()
    render(<Held value={3.5} allowHalf allowClear={false} onChange={onChange} />)
    expect(fills()).toEqual(['full', 'full', 'full', 'half', 'none'])
    fireEvent.click(star(4).querySelector('[data-half]')!)
    expect(onChange).toHaveBeenLastCalledWith(3.5)
  })

  it('previews the score under the pointer and puts the real one back', () => {
    const onHoverChange = vi.fn()
    render(<IRate value={1} onHoverChange={onHoverChange} aria-label="Score" />)
    fireEvent.mouseEnter(star(3))
    expect(fills().filter((f) => f === 'full')).toHaveLength(3)
    fireEvent.mouseLeave(screen.getByRole('slider'))
    expect(fills().filter((f) => f === 'full')).toHaveLength(1)
    expect(onHoverChange.mock.calls).toEqual([[3], [undefined]])
  })

  it('disabled is an image named by its score, and does not react', () => {
    const onChange = vi.fn()
    render(<IRate value={2} count={3} disabled onChange={onChange} />)
    const image = screen.getByRole('img', { name: '2 of 3 stars' })
    expect(image.hasAttribute('tabindex')).toBe(false)
    fireEvent.click(star(3))
    fireEvent.keyDown(image, { key: 'End' })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('ISwitch', () => {
  it('gives the next value, and the state text names it and toggles it', () => {
    const onChange = vi.fn()
    render(<ISwitch value={false} onChange={onChange} textOn="On" textOff="Off" />)
    const button = screen.getByRole('switch', { name: 'Off' })
    expect(button.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(screen.getByText('Off'))
    expect(onChange).toHaveBeenCalledWith(true, expect.anything())
  })

  it('sends id and aria to the button and the rest to the root, and title and desc name and describe it', () => {
    render(<ISwitch id="digest" title="Digest" desc="Mondays" aria-invalid="true" data-testid="root" />)
    const button = screen.getByRole('switch', { name: 'Digest' })
    expect(button.id).toBe('digest')
    expect(button.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(button.getAttribute('aria-describedby')!)!.textContent).toBe('Mondays')
    expect(screen.getByTestId('root').contains(button)).toBe(true)
  })

  it('cannot be toggled while loading', () => {
    const onChange = vi.fn()
    render(<ISwitch loading onChange={onChange} aria-label="Save" />)
    const button = screen.getByRole('switch', { name: 'Save' })
    expect(button.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(button)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps the focus while loading, and sends its value in a form', () => {
    const page = (loading: boolean) => (
      <form>
        <ISwitch loading={loading} value name="notify" aria-label="Save" />
      </form>
    )
    const { rerender, container } = render(page(false))
    const button = screen.getByRole('switch', { name: 'Save' })
    button.focus()
    rerender(page(true))
    expect(document.activeElement).toBe(button)
    expect(button.hasAttribute('disabled')).toBe(false)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(new FormData(container.querySelector('form')!).getAll('notify')).toEqual(['on'])
  })

  it('draws an unknown size and tone as the defaults', () => {
    render(<ISwitch value size="huge" colorOn="nope" aria-label="x" data-testid="root" />)
    expect(screen.getByTestId('root').className).toContain('ispa-switch--medium ispa-switch--success')
  })
})

describe('ISlider', () => {
  const rail = () => {
    const root = document.querySelector<HTMLElement>('.ispa-slider')!
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 200 } as DOMRect)
    return root
  }
  const Held = ({ onChange, onChangeEnd }: { onChange: (v: number) => void; onChangeEnd: (v: number) => void }) => {
    const [value, setValue] = useState(0)
    return <ISlider value={value} onChange={(next) => (setValue(next), onChange(next))} onChangeEnd={onChangeEnd} min={1} max={5} aria-label="Answer" />
  }
  const pointer = (el: Element, type: string, clientX: number) => fireEvent(el, new MouseEvent(type, { clientX, bubbles: true, cancelable: true }))

  it('the handle is the slider; a value outside the range shows at the end', () => {
    render(<ISlider value={9} min={1} max={5} aria-label="Answer" id="answer" />)
    const handle = screen.getByRole('slider', { name: 'Answer' })
    expect(handle.getAttribute('aria-valuenow')).toBe('5')
    expect(handle.id).toBe('answer')
  })

  it('follows a drag and ends it once, on release', () => {
    const onChange = vi.fn()
    const onChangeEnd = vi.fn()
    render(<Held onChange={onChange} onChangeEnd={onChangeEnd} />)
    const root = rail()
    pointer(root, 'pointerdown', 200)
    pointer(root, 'pointermove', 5000)
    expect(onChange.mock.calls).toEqual([[3], [5]])
    expect(onChangeEnd).not.toHaveBeenCalled()
    pointer(root, 'pointerup', 5000)
    pointer(root, 'pointermove', 100)
    expect(onChangeEnd.mock.calls).toEqual([[5]])
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('ends a key change when the key is released', () => {
    const onChangeEnd = vi.fn()
    render(<Held onChange={() => {}} onChangeEnd={onChangeEnd} />)
    const handle = screen.getByRole('slider')
    fireEvent.keyDown(handle, { key: 'End' })
    expect(onChangeEnd).not.toHaveBeenCalled()
    fireEvent.keyUp(handle, { key: 'End' })
    fireEvent.keyUp(handle, { key: 'Tab' })
    expect(onChangeEnd.mock.calls).toEqual([[5]])
  })

  it('disabled takes neither pointer nor key', () => {
    const onChange = vi.fn()
    render(<ISlider value={50} disabled onChange={onChange} aria-label="x" />)
    pointer(rail(), 'pointerdown', 300)
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('slider').getAttribute('aria-disabled')).toBe('true')
  })
})

describe('ISegmented', () => {
  const options = [
    { label: 'Day', value: 1 },
    { label: 'Week', value: 2, disabled: true },
    { label: 'Month', value: 3 },
  ]
  const radio = (name: string) => screen.getByRole('radio', { name })

  it('compares as text, has one tab stop, and skips disabled options with the keys', () => {
    const onChange = vi.fn()
    render(<StrictMode><ISegmented value="1" options={options} onChange={onChange} aria-label="Period" size="nope" /></StrictMode>)
    const group = screen.getByRole('radiogroup', { name: 'Period' })
    expect(group.className).toBe('ispa-segmented ispa-segmented--base')
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, -1, -1])
    fireEvent.keyDown(radio('Day'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(3)
    expect(document.activeElement).toBe(radio('Month'))
    fireEvent.click(radio('Week'))
    fireEvent.click(radio('Day'))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('disabled changes nothing', () => {
    const onChange = vi.fn()
    render(<ISegmented value={1} options={options} onChange={onChange} disabled aria-label="Period" />)
    fireEvent.click(radio('Month'))
    expect(onChange).not.toHaveBeenCalled()
    expect(radio('Month').getAttribute('aria-disabled')).toBe('true')
  })
})
