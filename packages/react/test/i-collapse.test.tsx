import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICollapse, type ICollapseProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
beforeEach(() => void (errors = vi.spyOn(console, 'error')))
afterEach(() => {
  cleanup()
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

const items: ICollapseProps['items'] = [
  { key: 'a', header: 'One', content: 'First body' },
  { key: 'b', header: 'Two', extra: <a href="#x">Edit</a>, content: <input aria-label="Name" /> },
  { key: 'c', header: 'Three', content: 'Third body', forceRender: true },
]
const header = (name: string) => screen.getByRole('button', { name })
const open = () => screen.queryAllByRole('button', { expanded: true }).map((b) => b.textContent)

describe('ICollapse', () => {
  it('builds content on the first opening and keeps it, hidden', () => {
    const onChange = vi.fn()
    render(<ICollapse items={items} onChange={onChange} />)
    expect(screen.queryByText('First body')).toBeNull()
    expect(screen.getByText('Third body')).toBeTruthy()
    fireEvent.click(header('One'))
    expect(onChange).toHaveBeenLastCalledWith(['a'])
    expect(screen.getByRole('region', { name: 'One' }).textContent).toBe('First body')
    fireEvent.click(header('One'))
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByText('First body').closest('[hidden]')).not.toBeNull()
  })
  it('opens several, or one with accordion', () => {
    const { unmount } = render(<ICollapse items={items} defaultValue={['a']} />)
    fireEvent.click(header('Two'))
    expect(open()).toEqual(['One', 'Two'])
    unmount()
    render(<ICollapse items={items} defaultValue={['a', 'c']} accordion />)
    expect(open()).toEqual(['One'])
    fireEvent.click(header('Two'))
    expect(open()).toEqual(['Two'])
  })
  it('leaves a controlled value to the page', () => {
    const onChange = vi.fn()
    const { rerender } = render(<ICollapse items={items} value={[]} onChange={onChange} />)
    fireEvent.click(header('One'))
    expect(onChange).toHaveBeenCalledWith(['a'])
    expect(open()).toEqual([])
    rerender(<ICollapse items={items} value={['b']} onChange={onChange} />)
    expect(open()).toEqual(['Two'])
  })
  it('keeps the extra outside the button, and toggles from the header around it', () => {
    render(<ICollapse items={items} />)
    expect(screen.getByRole('link').closest('button')).toBeNull()
    fireEvent.click(document.querySelectorAll('[data-part="header"]')[1]!)
    expect(open()).toEqual(['Two'])
  })
  it('opens the panel whose field asks to be shown', () => {
    render(<ICollapse items={[items[0]!, { ...items[1]!, forceRender: true }]} />)
    const field = document.querySelector('input')!
    act(() => void field.dispatchEvent(new Event('ispa:reveal', { bubbles: true })))
    expect(open()).toEqual(['Two'])
  })
  it('draws the looks, and an unknown size as base', () => {
    const { container, rerender } = render(<ICollapse items={items} size="huge" />)
    expect(container.firstElementChild!.className).toBe('i-collapse ispa-collapse ispa-collapse--framed ispa-collapse--base ispa-collapse--framed-base')
    rerender(<ICollapse items={items} ghost size="lg" />)
    expect(container.firstElementChild!.className).toContain('ispa-collapse--ghost ispa-collapse--lg ispa-collapse--ghost-lg')
    rerender(<ICollapse items={items} bordered={false} />)
    expect(container.firstElementChild!.className).toContain('ispa-collapse--borderless')
  })
})
