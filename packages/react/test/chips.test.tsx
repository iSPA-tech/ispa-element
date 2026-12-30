import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IChipGroup, ITag, type IChipGroupProps, type IChipValue } from '../src'

let errors: ReturnType<typeof vi.spyOn>
const mount = (node: React.ReactNode) => {
  errors = vi.spyOn(console, 'error')
  return render(<StrictMode>{node}</StrictMode>)
}
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  cleanup()
  vi.restoreAllMocks()
})

const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma', disabled: true }]

describe('IChipGroup', () => {
  const changes = vi.fn()
  function Controlled({ initial, ...props }: Omit<IChipGroupProps, 'label'> & { initial: IChipValue | IChipValue[] }) {
    const [value, setValue] = useState(initial)
    return <IChipGroup label="Type" options={options} {...props} value={value} onChange={(next) => (changes(next), setValue(next))} />
  }

  it('keeps a value whose option is not there yet when multiple', () => {
    mount(<Controlled multiple initial={['later', 'b']} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alpha' }))
    expect(changes).toHaveBeenLastCalledWith(['later', 'a', 'b'])
  })

  it('posts such a value with a native form too, but not one of a disabled group, nor without a name', () => {
    const posted = (props: Omit<IChipGroupProps, 'label'>) => {
      const { container, unmount } = mount(<form><IChipGroup label="Type" options={options} {...props} /></form>)
      const sent = [...new FormData(container.querySelector('form')!)].map(([name, value]) => `${name}=${String(value)}`)
      unmount()
      return sent
    }
    expect(posted({ multiple: true, name: 'type', value: ['later', 7, 'a'] })).toEqual(['type[]=later', 'type[]=7', 'type[]=a'])
    expect(posted({ multiple: true, name: 'type', disabled: true, value: ['later', 'a'] })).toEqual([])
    expect(posted({ multiple: true, value: ['later', 'a'] })).toEqual([])
    expect(posted({ name: 'type', value: 'later' })).toEqual([])
  })

  it('gives a list in option order when multiple, under the name of the group', () => {
    mount(<Controlled multiple name="type" initial={['b']} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alpha' }))
    expect(changes).toHaveBeenLastCalledWith(['a', 'b'])
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Alpha' }).name).toBe('type[]')
    expect(screen.getByRole('group', { name: 'Type' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Gamma' }).disabled).toBe(true)
  })

  it('gives one value as radios, and draws unknown variants as the defaults', () => {
    mount(<Controlled initial="a" size="huge" />)
    fireEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    expect(changes).toHaveBeenLastCalledWith('b')
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Alpha' }).checked).toBe(false)
    expect(screen.getByRole('group').querySelector('[data-part="face"]')!.className).toContain('__face--base')
  })
})

describe('ITag', () => {
  it('goes away with its close button and moves the focus to the next one', () => {
    mount(
      <div>
        <ITag closable>One</ITag>
        <ITag closable>Two</ITag>
      </div>,
    )
    const [first, second] = screen.getAllByRole('button', { name: 'Close' })
    first!.focus()
    fireEvent.click(first!)
    expect(screen.queryByText('One')).toBeNull()
    expect(document.activeElement).toBe(second)
  })

  it('stays when the listener prevents the close', () => {
    const onClose = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    mount(<ITag closable onClose={onClose}>Kept</ITag>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClose).toHaveBeenCalled()
    expect(screen.getByText('Kept')).toBeTruthy()
  })

  it('draws an unknown colour as default and fills a custom one with readable text', () => {
    mount(
      <>
        <ITag color="constructor">Odd</ITag>
        <ITag color="#ffd700">Gold</ITag>
      </>,
    )
    expect(screen.getByText('Odd').className).toContain('ispa-tag--default')
    const gold = screen.getByText('Gold')
    expect(gold.className).toBe('ispa-tag')
    expect(gold.style.color).toBe('rgb(0, 0, 0)')
  })
})
