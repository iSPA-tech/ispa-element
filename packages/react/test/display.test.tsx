import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IAvatar, IAvatarGroup, ICount, IEmpty, IProgress, IRatingSummary, IResult, IspaProvider, IStatistic, IUsageMeter } from '../src'

const errors = vi.spyOn(console, 'error')
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  // React reports an update outside act() and a wrong prop through console.error.
  expect(errors).not.toHaveBeenCalled()
  errors.mockClear()
})

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!

describe('IAvatar', () => {
  it('draws unknown sizes and shapes as the default, and `pixels` is not a size a page can ask for', () => {
    const { rerender } = render(<IAvatar size="huge" shape="star" />)
    expect(find('.ispa-avatar').className).toBe('ispa-avatar ispa-avatar--default ispa-avatar--circle')
    rerender(<IAvatar size="pixels" />)
    expect(find('.ispa-avatar').className).toContain('ispa-avatar--default')
  })

  it('passes a number of pixels as custom properties', () => {
    render(<IAvatar size="72" />)
    expect(find('.ispa-avatar').classList).toContain('ispa-avatar--pixels')
    expect(find('.ispa-avatar').style.getPropertyValue('--avatar-size')).toBe('72px')
    expect(find('.ispa-avatar').style.getPropertyValue('--avatar-font')).toBe('36px')
  })

  it('gives way to its children when the picture fails, and tries a new picture', () => {
    const onError = vi.fn()
    const { rerender } = render(<IAvatar src="/a.png" alt="An Nguyen" onError={onError}>AN</IAvatar>)
    fireEvent.error(screen.getByRole('img', { name: 'An Nguyen' }))
    expect(onError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('img', { name: 'An Nguyen' }).textContent).toBe('AN')
    rerender(<IAvatar src="/b.png" alt="An Nguyen">AN</IAvatar>)
    expect(screen.getByRole('img', { name: 'An Nguyen' }).getAttribute('src')).toBe('/b.png')
  })
})

describe('IAvatarGroup', () => {
  it.each([['small', 'small'], ['large', 'large'], ['huge', 'default'], [72, 'pixels'], ['72', 'pixels']])('takes the overlap of its size: %s', (size, modifier) => {
    const { container } = render(<IAvatarGroup items={[{ name: 'Linh Tran' }]} size={size} />)
    expect((container.firstChild as HTMLElement).className).toBe(`ispa-avatar-group ispa-avatar-group--${modifier}`)
  })

  it('counts the rest in one chip that names them, with initials taken by character', () => {
    render(<IAvatarGroup items={[{ name: 'linh tran' }, { name: '😀 x' }, { name: 'Chi' }, { name: 'Dung' }]} max={2} />)
    expect(screen.getByRole('group', { name: 'Members' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'linh tran' }).textContent).toBe('LT')
    expect(screen.getByRole('img', { name: '😀 x' }).textContent).toBe('😀X')
    expect(screen.getByRole('img', { name: '2 more: Chi, Dung' }).textContent).toBe('+2')
  })
})

describe('IProgress', () => {
  it('is a named progress bar with the value kept between 0 and 100', () => {
    const { rerender } = render(<IProgress percent={140} />)
    expect(screen.getByRole('progressbar', { name: 'Progress' }).getAttribute('aria-valuenow')).toBe('100')
    expect(find('.ispa-progress').classList).toContain('ispa-progress--success')
    rerender(<IProgress percent={Number.NaN} aria-label="Upload" />)
    expect(screen.getByRole('progressbar', { name: 'Upload' }).getAttribute('aria-valuenow')).toBe('0')
    expect(find('.ispa-progress__bar').style.getPropertyValue('--gap')).toBe('100%')
  })

  it('takes a known stroke colour over the status, and ignores an unknown one, type and size', () => {
    const { rerender } = render(<IProgress status="exception" strokeColor="info" />)
    expect(find('.ispa-progress').classList).toContain('ispa-progress--info')
    rerender(<IProgress status="exception" strokeColor="constructor" type="pie" size="huge" />)
    expect(find('.ispa-progress').className).toBe('ispa-progress ispa-progress--danger ispa-progress--default')
  })

  it('draws a ring with its own block', () => {
    render(<IProgress type="circle" size="small" percent={50} />)
    expect(screen.getByRole('progressbar').className).toBe('ispa-progress-ring ispa-progress-ring--primary ispa-progress-ring--small')
    expect(screen.getByRole('progressbar').textContent).toBe('50%')
  })
})

describe('ICount and IStatistic', () => {
  let frames: FrameRequestCallback[] = []
  const frame = (now: number) => act(() => frames.splice(0).forEach((run) => run(now)))
  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => frames.push(run))
    vi.stubGlobal('cancelAnimationFrame', () => (frames = []))
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '200ms' }))
  })
  const shown = () => find('[data-part="value"] [data-part="value"], .ispa-count__value').textContent

  it.each([false, true])('does not count on first render, then counts to the new value (strict mode: %s)', (strict) => {
    const view = (value: number) => (strict ? <StrictMode><ICount value={value} /></StrictMode> : <ICount value={value} />)
    const { rerender } = render(view(100))
    expect(shown()).toBe('100')
    expect(frames).toHaveLength(0)
    rerender(view(200))
    // Assistive technology gets the final number while the digits are still on their way.
    expect(find('[data-part="final-text"]').textContent).toBe('200')
    expect(shown()).toBe('100')
    frame(0)
    frame(100)
    expect(Number(shown())).toBeGreaterThan(100)
    expect(Number(shown())).toBeLessThan(200)
    frame(1000)
    expect(shown()).toBe('200')
    expect(document.querySelector('[data-part="final-text"]')).toBeNull()
  })

  it('shows the placeholder without a number, and rolls digits as an odometer', () => {
    const { rerender } = render(<ICount value={null} duration="never" />)
    expect(shown()).toBe('—')
    expect(find('.ispa-count').classList).toContain('ispa-count--base')
    rerender(<ICount value={1234} mode="odometer" />)
    expect(document.querySelectorAll('[data-part="digit-column"]')).toHaveLength(4)
    expect(find('[data-part="final-text"]').textContent).toBe('1,234')
    expect(frames).toHaveLength(0)
  })

  it('formats a number with the precision, and shows other text as it is', () => {
    const { rerender } = render(<IStatistic title="Revenue" prefix="$" value="1234.5" precision={2} />)
    expect(find('[data-part="value"]').textContent).toBe('$1,234.50')
    rerender(<IStatistic title="Plan" value="Business" />)
    expect(find('[data-part="value"]').textContent).toBe('Business')
  })
})

describe('IUsageMeter', () => {
  it('is a meter named by its label, with the warning in words', () => {
    render(<IUsageMeter label="Storage" unit="GB" max={50} segments={[{ label: 'Photos', value: 41, color: 'nope' as never }]} />)
    const meter = screen.getByRole('meter', { name: 'Storage' })
    expect(meter.getAttribute('aria-valuetext')).toBe('41 GB of 50 GB used. Almost at the limit')
    expect(find('[data-part="segment"]').className).toContain('ispa-usage-meter__segment--warning')
    expect(find('[data-part="status"]').textContent).toBe('Almost at the limit')
  })

  it('never runs past the track, and takes its texts from the provider', () => {
    render(
      <IspaProvider t={(key, fallback) => (key === 'ispa.usage-meter.full' ? 'Full' : fallback)}>
        <IUsageMeter max={10} segments={[{ label: 'a', value: 15 }, { label: 'b', value: 5 }]} />
      </IspaProvider>,
    )
    expect(screen.getByRole('meter', { name: '20 of 10 used' }).getAttribute('aria-valuenow')).toBe('10')
    expect([...document.querySelectorAll<HTMLElement>('[data-part="segment"]')].map((el) => el.style.width)).toEqual(['75%', '25%'])
    expect(find('[data-part="status"]').textContent).toBe('Full')
  })
})

describe('IRatingSummary', () => {
  it('names the stars and fills a half one', () => {
    render(<IRatingSummary average={3.5} count={10} distribution={{ 5: 4 }} />)
    expect(screen.getByRole('img', { name: '3.5 of 5 stars' })).toBeTruthy()
    expect([...document.querySelectorAll('[data-star]')].map((el) => el.getAttribute('data-fill'))).toEqual(['full', 'full', 'full', 'half', 'none'])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('writes one star and one review in the singular', () => {
    render(<IRatingSummary average={1} count={1} distribution={{ 1: 1 }} />)
    expect(screen.getByText('1 star')).toBeTruthy()
    expect(screen.getByText('2 stars')).toBeTruthy()
    expect(screen.getByText('1 review')).toBeTruthy()
  })

  it('picks and releases a level by itself', () => {
    const onChange = vi.fn()
    render(<IRatingSummary filterable count={10} onChange={onChange} />)
    const row = screen.getByRole('button', { name: /4 stars/ })
    fireEvent.click(row)
    expect(row.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(row)
    expect(onChange.mock.calls).toEqual([[4], [null]])
  })

  it('follows `value` when the page holds it, and escapes the structured data', () => {
    render(<IRatingSummary filterable value={5} average={4} count={2} jsonLd itemReviewed={{ name: '</script>' }} />)
    fireEvent.click(screen.getByRole('button', { name: /4 stars/ }))
    expect(screen.getByRole('button', { name: /4 stars/ }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('button', { name: /5 stars/ }).getAttribute('aria-pressed')).toBe('true')
    const data = find('script[type="application/ld+json"]').textContent!
    expect(data).not.toContain('<')
    expect(JSON.parse(data).name).toBe('</script>')
  })
})

describe('IEmpty and IResult', () => {
  it('has a default title and picture, and the small look', () => {
    const { rerender } = render(<IEmpty />)
    expect(screen.getByText('Nothing here yet')).toBeTruthy()
    expect(find('svg').getAttribute('width')).toBe('24')
    rerender(<IEmpty simple title="No rows" action={<button type="button">Add</button>} />)
    expect(find('.ispa-empty').classList).toContain('ispa-empty--simple')
    expect(find('svg').getAttribute('width')).toBe('20')
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
  })

  it('reads the HTTP codes and unknown statuses as one of the four looks', () => {
    const { rerender } = render(<IResult status="404" title="Page not found" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Page not found' })).toBeTruthy()
    expect(find('.ispa-result').classList).toContain('ispa-result--warning')
    rerender(<IResult status="500" />)
    expect(find('.ispa-result').classList).toContain('ispa-result--error')
    rerender(<IResult status="constructor" />)
    expect(find('.ispa-result').classList).toContain('ispa-result--info')
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
