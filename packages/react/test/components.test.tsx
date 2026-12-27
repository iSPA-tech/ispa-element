import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { act, StrictMode, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IActionBar, IAlert, ICard, ICountdown, IDescriptions, ISteps, IspaProvider } from '../src'

afterEach(cleanup)

describe('IAlert', () => {
  it('is announced at once only when the person must act', () => {
    render(<><IAlert variant="error">Failed</IAlert><IAlert variant="constructor">Plain</IAlert></>)
    expect(screen.getByRole('alert').className).toContain('ispa-alert--danger')
    expect(screen.getByRole('status').className).toContain('ispa-alert--default')
  })

  it('hides by itself, and only when the page says so once `open` is given', () => {
    const onDismiss = vi.fn()
    const { rerender } = render(<IAlert dismissible onDismiss={onDismiss}>Saved</IAlert>)
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(screen.queryByText('Saved')).toBeNull()
    rerender(<IAlert key="held" open dismissible onDismiss={onDismiss}>Saved</IAlert>)
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.getByText('Saved')).toBeTruthy()
  })

  it('names the button through the provider', () => {
    render(<IspaProvider t={(key) => key}><IAlert dismissible>Saved</IAlert></IspaProvider>)
    expect(screen.getByRole('button', { name: 'ispa.alert.dismiss' })).toBeTruthy()
  })
})

describe('ICard', () => {
  it('has a bar only with a title or an extra, and skeleton lines in place of the content while it loads', () => {
    const { container, rerender } = render(<ICard>Body</ICard>)
    expect(container.querySelector('[data-part="head"]')).toBeNull()
    rerender(<ICard extra="More" loading>Body</ICard>)
    expect(container.querySelector('[data-part="head"]')?.textContent).toBe('More')
    expect(screen.queryByText('Body')).toBeNull()
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true')
  })
})

describe('IActionBar', () => {
  it('counts the rows, takes a message of the page, and is out of reach while closed', () => {
    const { container, rerender } = render(<IActionBar variant="bulk" count={3} actions={<button type="button">Delete</button>} />)
    expect((container.firstChild as HTMLElement).hidden).toBe(true)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<IActionBar open variant="bulk" count={Number.NaN} />)
    expect(screen.getByRole('status').textContent).toBe('0 selected')
    rerender(<IActionBar open>Two drafts</IActionBar>)
    expect(screen.getByRole('status').textContent).toBe('Two drafts')
  })

  it('publishes the height it takes and hands the focus back when it closes', () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && !this.hidden ? 60 : 0
    })
    const offset = () => document.documentElement.style.getPropertyValue('--ispa-action-bar-offset')
    const Page = ({ open }: { open: boolean }) => <><button type="button">Row</button><IActionBar open={open} actions={<button type="button">Save</button>} /></>
    const { rerender, unmount } = render(<StrictMode><Page open /></StrictMode>)
    expect(offset()).toBe('72px')
    act(() => screen.getByText('Row').focus())
    act(() => screen.getByText('Save').focus())
    rerender(<StrictMode><Page open={false} /></StrictMode>)
    expect(document.activeElement).toBe(screen.getByText('Row'))
    unmount()
    expect(offset()).toBe('')
    height.mockRestore()
  })
})

describe('ISteps', () => {
  it('takes the status from the step, else from the current one', () => {
    render(<ISteps current={1} status="error" items={[{ title: 'A' }, { title: 'B' }, { title: 'C', status: 'nope' }]} />)
    const items = screen.getAllByRole('listitem')
    expect(items.map((li) => li.dataset.status)).toEqual(['finish', 'error', 'wait'])
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null])
    expect(items[0]!.textContent).toBe('CompletedA')
  })
})

describe('IDescriptions', () => {
  it('starts a new row for an item that does not fit and fills the last one', () => {
    const { container } = render(<IDescriptions bordered column={2} items={[{ label: 'A', value: 1 }, { label: 'B', value: 2, span: 2 }, { label: 'C', value: 0 }]} />)
    expect([...container.querySelectorAll('tr')].map((tr) => tr.querySelectorAll('td').length)).toEqual([2, 1])
    expect(screen.getAllByRole('rowheader')).toHaveLength(3)
    expect([...container.querySelectorAll('td')].map((td) => td.colSpan)).toEqual([1, 1, 3])
  })
})

describe('ICountdown', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') }))
  afterEach(() => void vi.useRealTimers())
  const values = () => [...document.querySelectorAll('[data-part="value"]')].map((el) => el.textContent)

  it('ticks, ends once, and tells the page', async () => {
    const onFinish = vi.fn()
    // The units are a new array in each render, which must not start the countdown again.
    function Page() {
      const [, again] = useState(0)
      return <><ICountdown to="2027-01-01T00:00:03Z" units={['minutes', 'seconds']} onFinish={onFinish} /><button type="button" onClick={() => again((n) => n + 1)}>Again</button></>
    }
    render(<StrictMode><Page /></StrictMode>)
    expect(values()).toEqual(['00', '03'])
    fireEvent.click(screen.getByRole('button'))
    await act(async () => void vi.advanceTimersByTime(1000))
    expect(values()).toEqual(['00', '02'])
    await act(async () => void vi.advanceTimersByTime(5000))
    expect(screen.getByRole('timer').dataset.state).toBe('ended')
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it('shows the ended state for a date in the past or no date, without telling the page', () => {
    const onFinish = vi.fn()
    render(<><ICountdown to="2020-01-01T00:00:00Z" onFinish={onFinish} /><ICountdown to="soon" onFinish={onFinish} /></>)
    expect(screen.getAllByRole('timer').map((el) => el.dataset.state)).toEqual(['ended', 'ended'])
    expect(onFinish).not.toHaveBeenCalled()
  })
})
