import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IAttentionStrip, IBadgeCount, IBreadcrumb, IspaProvider, IStatStrip, IStatTile, type IStatTileProps } from '../src'

const errors = vi.spyOn(console, 'error')
afterEach(() => {
  cleanup()
  // React reports an update outside act() and a wrong prop through console.error.
  expect(errors).not.toHaveBeenCalled()
  errors.mockClear()
})

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]

describe('IStatTile', () => {
  it('derives the change from the previous value and colours it by which way is good', () => {
    const { rerender } = render(<IStatTile label="Orders" value={115} previous={100} />)
    expect(find('[data-part="delta"]').textContent).toBe('+15%')
    expect(find('[data-part="delta"]').classList).toContain('ispa-stat-tile__delta--delta-up')
    rerender(<IStatTile label="Orders" value={115} previous={100} reverse />)
    expect(find('[data-part="delta"]').classList).toContain('ispa-stat-tile__delta--delta-down')
    rerender(<IStatTile label="Orders" value={115} delta={0.01} />)
    expect(find('[data-part="delta"]').textContent).toBe('0%')
    expect(find('[data-part="delta"] svg')).toBeNull()
  })

  it('shows a dash for an empty value, text as it is, and the full number of a compacted one', () => {
    const { rerender } = render(<IStatTile value={null} />)
    expect(find('[data-part="value"]').textContent).toBe('-')
    rerender(<IStatTile value="Business" />)
    expect(find('[data-part="value"]').textContent).toBe('Business')
    rerender(<IStatTile value={2500000} />)
    expect(find('[data-part="value"]').textContent).toBe('2.5M')
    expect(find('[data-part="value"]').title).toBe('2,500,000')
  })

  it('draws the currency sign on the side the locale writes it', () => {
    const { rerender } = render(<IStatTile value={0} />)
    const text = (props: Partial<IStatTileProps>) => {
      rerender(<IStatTile format="currency" {...props} />)
      return find('[data-part="value"]').textContent!.replace(/\s/g, '')
    }
    expect(text({ value: 187268, currency: 'USD' })).toBe('$187,268')
    expect(find('.ispa-stat-tile__unit-before').textContent).toBe('$')
    expect(find('.ispa-stat-tile__unit')).toBeNull()
    expect(text({ value: 0, currency: 'USD' })).toBe('$0')
    expect(text({ value: -187268, currency: 'USD' })).toBe('-$187,268')
    expect(text({ value: 12345678901, currency: 'USD' })).toBe('$12.3B')
    expect(find('[data-part="value"]').title).toBe('$12,345,678,901')
    expect(text({ value: 1234, currency: 'EUR', locale: 'de-DE' })).toBe('1.234€')
    expect(text({ value: 1234, currency: 'VND', locale: 'vi-VN' })).toBe('1.234₫')
    expect(find('.ispa-stat-tile__unit').textContent).toBe('₫')
    expect(find('.ispa-stat-tile__unit-before')).toBeNull()
    expect(text({ value: 4.56, format: 'percent' })).toBe('4.6%')
    expect(text({ value: 2.45, format: 'number', fractionDigits: 1, suffix: 's' })).toBe('2.5')
  })

  it('draws an unknown tone as the default, and never warns about a zero', () => {
    const { rerender } = render(<IStatTile value={3} tone="loud" />)
    expect(find('.ispa-stat-tile').dataset.tone).toBe('default')
    expect(find('[data-part="dot"]')).toBeNull()
    rerender(<IStatTile value={0} tone="danger" valueTone="danger" />)
    expect(find('[data-part="dot"]')).toBeNull()
    expect(find('.ispa-stat-tile').classList).toContain('ispa-stat-tile--ink')
  })

  it('is a link with a safe href, a button with a click handler alone, and else neither', () => {
    const onClick = vi.fn()
    const { rerender } = render(<IStatTile label="Open reports" value={2} href="/reports" />)
    expect(screen.getByRole('link', { name: /Open reports/ }).getAttribute('href')).toBe('/reports')
    rerender(<IStatTile label="Open reports" value={2} href="javascript:alert(1)" onClick={onClick} />)
    fireEvent.click(screen.getByRole('button', { name: /Open reports/ }))
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(<IStatTile label="Open reports" value={2} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('replaces the value with a busy block while loading and draws the chart after', () => {
    const { rerender } = render(<IStatTile value={5} chart={<i data-testid="chart" />} loading />)
    expect(find('[aria-busy="true"]')).toBeTruthy()
    expect(screen.queryByTestId('chart')).toBeNull()
    rerender(<IStatTile value={5} chart={<i data-testid="chart" />} />)
    expect(screen.getByTestId('chart')).toBeTruthy()
  })
})

describe('IStatStrip', () => {
  it('makes cells of its tiles and lets an odd last one, also inside a fragment, fill the row', () => {
    render(
      <IStatStrip cols={4}>
        <IStatTile label="A" />
        <>
          <IStatTile label="B" />
          <IStatTile label="C" />
        </>
        {false}
      </IStatStrip>,
    )
    const tiles = all('.ispa-stat-tile')
    expect(tiles.every((tile) => tile.classList.contains('ispa-stat-tile--cell'))).toBe(true)
    expect(tiles.map((tile) => tile.classList.contains('ispa-stat-tile--span-to-lg'))).toEqual([false, false, true])
  })

  it('takes an unknown number of columns as six, and hands its locale to tiles without their own', () => {
    render(
      <IStatStrip cols={9} locale="de-DE">
        <IStatTile value={1234} />
        <IStatTile value={1234} locale="en-US" />
      </IStatStrip>,
    )
    expect(find('.ispa-stat-strip').classList).toContain('ispa-stat-strip--cols-6')
    expect(all('[data-part="value"]').map((value) => value.textContent)).toEqual(['1.234', '1,234'])
  })
})

describe('IAttentionStrip', () => {
  const item = (key: string, count: number | boolean, more = {}) => ({ key, count, label: key, ...more })

  it('leaves out empty rows, puts danger first, then the larger counts, and caps', () => {
    render(<IAttentionStrip max={3} items={[item('two', 2), item('none', 0), item('no', false), item('nine', 9), item('flag', true, { tone: 'danger' }), item('one', 1)]} />)
    expect(screen.getByRole('region', { name: 'Needs attention' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['!flag', '9nine', '2two'])
  })

  it('renders nothing when nothing needs attention', () => {
    const { container } = render(<IAttentionStrip items={[item('none', 0)]} />)
    expect(container.innerHTML).toBe('')
  })

  it('gives a link for an href, a button for a handler, and nothing for neither', () => {
    const onAction = vi.fn()
    render(
      <IspaProvider t={(key, fallback) => (key === 'text.dashboard.attention.open' ? 'Xử lý' : fallback)}>
        <IAttentionStrip items={[item('a', 3, { href: '/a' }), item('b', 2, { onAction, action: 'Fix' }), item('c', 1)]} />
      </IspaProvider>,
    )
    expect(screen.getByRole('link', { name: 'Xử lý' }).getAttribute('href')).toBe('/a')
    fireEvent.click(screen.getByRole('button', { name: 'Fix' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(all('[data-part="action"]')).toHaveLength(2)
  })

  it('has no link while disabled', () => {
    render(<IAttentionStrip items={[item('a', 1, { href: '/a', disabled: true })]} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Handle' }).disabled).toBe(true)
  })
})

describe('IBreadcrumb', () => {
  it('names the navigation, keeps the last crumb as text and makes a button of a crumb that only has a handler', () => {
    const onClick = vi.fn()
    render(<IBreadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Folder', onClick }, { label: 'Bad', href: 'javascript:x', onClick }, { label: 'File', href: '/file' }]} />)
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/')
    act(() => screen.getByRole('button', { name: 'Folder' }).click())
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('link', { name: 'File' })).toBeNull()
    expect(find('[aria-current="page"]').textContent).toBe('File')
    expect(screen.queryByRole('button', { name: 'Bad' })).toBeNull()
    expect(all('[data-part="separator"]')).toHaveLength(3)
  })
})

describe('IBadgeCount', () => {
  it('caps the count and hides a zero unless asked', () => {
    const { rerender } = render(<IBadgeCount count={120} />)
    expect(find('[data-part="count"]').textContent).toBe('99+')
    rerender(<IBadgeCount count={0} />)
    expect(find('[data-part="count"]')).toBeNull()
    rerender(<IBadgeCount count={0} showZero />)
    expect(find('[data-part="count"]').textContent).toBe('0')
  })

  it('sits on the corner only when it wraps something, moved by the offset', () => {
    const { rerender } = render(<IBadgeCount count={1} offset={[4, 6]} />)
    expect(find('[data-part="count"]').style.marginTop).toBe('')
    rerender(<IBadgeCount count={1} offset={[4, 6]}>Inbox</IBadgeCount>)
    expect(find('[data-part="count"]').classList).toContain('ispa-badge-count__count--wraps')
    expect(find('[data-part="count"]').style.marginRight).toBe('-4px')
    expect(find('[data-part="count"]').style.marginTop).toBe('6px')
  })

  it('says the label in place of the number', () => {
    render(<IBadgeCount count={3} label="3 unread messages" />)
    expect(find('[data-part="count"]').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByText('3 unread messages')).toBeTruthy()
  })

  it('draws an unknown status as the default', () => {
    render(<IBadgeCount status="odd" text="Off" />)
    expect(find('[data-part="status"]').classList).toContain('ispa-badge-count__status--default')
  })
})
