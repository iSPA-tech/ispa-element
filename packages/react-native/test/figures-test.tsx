import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { IBreadcrumb } from '../src/components/i-breadcrumb'
import { ICopyButton } from '../src/components/i-copy-button'
import { ICount } from '../src/components/i-count'
import { ICountdown } from '../src/components/i-countdown'
import { IDescriptions } from '../src/components/i-descriptions'
import { IQrCode } from '../src/components/i-qr-code'
import { IRatingSummary } from '../src/components/i-rating-summary'
import { IReadMore } from '../src/components/i-read-more'
import { IStatStrip } from '../src/components/i-stat-strip'
import { IStatTile } from '../src/components/i-stat-tile'
import { IStatistic } from '../src/components/i-statistic'
import { ISteps } from '../src/components/i-steps'
import { ITimeline, ITimelineItem } from '../src/components/i-timeline'
import { IUsageMeter } from '../src/components/i-usage-meter'
import { lightColors } from '../src/theme/tokens.g'
import { expectAccessible, show } from './harness'

afterEach(() => jest.useRealTimers())
const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms))
const styleOf = (testID: string) => screen.getAllByTestId(testID, { includeHiddenElements: true }).map((node) => StyleSheet.flatten(node.props.style) as Record<string, unknown>)
const none = () => {}

describe('IBreadcrumb', () => {
  it('has links before the current page, which is no link even with a press', async () => {
    const press = jest.fn()
    await show(<IBreadcrumb items={[{ label: 'Home', onPress: press }, { label: 'Cups' }, { label: 'Mug', onPress: press }]} />)
    await fireEvent.press(screen.getByRole('link', { name: 'Home' }))
    expect(press).toHaveBeenCalledTimes(1)
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByLabelText('Breadcrumb')).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IBreadcrumb items={[{ label: 'Home', onPress: none }, { label: 'Cups' }, { label: 'Mug' }]} />
        <IBreadcrumb separator="slash" items={[{ label: 'Settings', onPress: none }, { label: 'Billing' }]} />
      </>,
    )
  })
})

describe('ICopyButton', () => {
  it('copies, says so, and goes back', async () => {
    jest.useFakeTimers()
    const copy = jest.fn()
    await show(<ICopyButton value="SPRING10" onCopy={copy} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Copy' }))
    expect(copy).toHaveBeenCalledWith('SPRING10')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
    await pass(2000)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })

  it('shows a failure for a refused clipboard and for an empty text', async () => {
    const error = jest.fn()
    const copy = jest.fn(() => Promise.reject(new Error('refused')))
    const view = await show(<ICopyButton value="x" onCopy={copy} onError={error} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Copy' }))
    expect(screen.getByRole('button', { name: 'Copy failed, select the text' })).toBeTruthy()
    await view.unmount()
    await show(<ICopyButton value="" onCopy={copy} onError={error} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Copy' }))
    expect(copy).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ICopyButton value="a" label="Copy code" onCopy={none} />
        <ICopyButton value="a" variant="primary" onCopy={none} />
        <ICopyButton value="a" variant="ghost" disabled onCopy={none} />
      </>,
    )
  })
})

describe('ICount', () => {
  it('counts to a new value while a screen reader has the final one', async () => {
    jest.useFakeTimers()
    const view = await show(<ICount value={100} />)
    expect(screen.getByText('100')).toBeTruthy()
    await view.rerender(<ICount value={1100} />)
    await pass(100)
    const shown = Number(String(screen.getByLabelText('1,100').props.children).replace(',', ''))
    expect(shown).toBeGreaterThan(100)
    expect(shown).toBeLessThan(1100)
    await pass(500)
    expect(screen.getByText('1,100')).toBeTruthy()
  })

  it('shows the placeholder without a number and one label for an odometer', async () => {
    const view = await show(<ICount value={null} />)
    expect(screen.getByText('—')).toBeTruthy()
    await view.rerender(<ICount value={2041} mode="odometer" />)
    expect(screen.getByLabelText('2,041')).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ICount value={5} />
        <ICount value={1234} mode="odometer" />
        <ICount value={null} />
      </>,
    )
  })
})

describe('ICountdown', () => {
  it('ticks, ends and finishes once', async () => {
    jest.useFakeTimers()
    const finish = jest.fn()
    await show(<ICountdown to={Date.now() + 2500} units={['minutes', 'seconds']} onFinish={finish} />)
    expect(screen.getByRole('timer').props.accessibilityValue).toEqual({ text: '0 minutes left' })
    expect(screen.getByText('02', { includeHiddenElements: true })).toBeTruthy()
    await pass(3000)
    await pass(3000)
    expect(screen.getByRole('timer').props.accessibilityValue).toEqual({ text: 'Ended' })
    expect(finish).toHaveBeenCalledTimes(1)
  })

  it('does not finish for a date in the past', async () => {
    const finish = jest.fn()
    await show(<ICountdown to="not a date" onFinish={finish} />)
    expect(screen.getByRole('timer').props.accessibilityValue).toEqual({ text: 'Ended' })
    expect(finish).not.toHaveBeenCalled()
  })

  it('is readable', async () => {
    jest.useFakeTimers()
    await expectAccessible(
      <>
        <ICountdown to={Date.now() + 90_000_000} />
        <ICountdown to={Date.now() + 9000} look="flip" />
        <ICountdown to={0} />
      </>,
    )
  })
})

describe('IDescriptions', () => {
  const items = [{ label: 'Plan', value: 'Business' }, { label: 'Note', value: <Text>Own</Text> }]

  it('reads a pair of text as one stop and leaves a value of its own reachable', async () => {
    await show(<IDescriptions items={items} />)
    const rows = screen.getAllByText(/Plan|Note/).map((node) => {
      let at = node.parent
      while (at && at.props.role !== 'row') at = at.parent
      return at?.props.accessible
    })
    expect(rows).toEqual([true, false])
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IDescriptions items={items} />
        <IDescriptions bordered size="small" column={2} items={items} />
      </>,
    )
  })
})

describe('IQrCode', () => {
  it('is an image with its value, and says when the text does not fit', async () => {
    const view = await show(<IQrCode value="https://ispa.tech" />)
    expect(screen.getByRole('image', { name: 'QR code' }).props.accessibilityValue).toEqual({ text: 'https://ispa.tech' })
    await view.rerender(<IQrCode value={'x'.repeat(5000)} />)
    expect(screen.getByText('This text is too long for a QR code')).toBeTruthy()
    expect(screen.queryByRole('image')).toBeNull()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IQrCode value="a" color="primary" />
        <IQrCode value={'x'.repeat(5000)} />
      </>,
    )
  })
})

describe('IRatingSummary', () => {
  it('writes one star and one review in the singular', async () => {
    await show(<IRatingSummary average={1} count={1} distribution={{ 1: 1 }} />)
    expect(screen.getByText('1 star')).toBeTruthy()
    expect(screen.getByText('2 stars')).toBeTruthy()
    expect(screen.getByText('1 review')).toBeTruthy()
  })

  it('picks a level and clears it', async () => {
    const change = jest.fn()
    await show(<IRatingSummary average={4} count={10} distribution={{ 5: 5, 4: 20 }} filterable onChange={change} />)
    // A distribution larger than the count never overflows the track.
    expect(styleOf('ispa-rating-fill').map((style) => style.width)).toEqual(['50%', '100%', '0%', '0%', '0%'])
    const five = screen.getByRole('button', { name: /5 stars/ })
    await fireEvent.press(five)
    expect(change).toHaveBeenLastCalledWith(5)
    expect(screen.getByRole('button', { name: /5 stars/ }).props.accessibilityState).toMatchObject({ selected: true })
    await fireEvent.press(screen.getByRole('button', { name: 'Clear filter' }))
    expect(change).toHaveBeenLastCalledWith(null)
    expect(screen.queryByRole('button', { name: 'Clear filter' })).toBeNull()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IRatingSummary average={4.5} count={214} distribution={{ 5: 150 }} />
        <IRatingSummary average={4.2} count={58} filterable value={4} />
      </>,
    )
  })
})

describe('IReadMore', () => {
  const height = (value: number) => ({ nativeEvent: { layout: { height: value } } })

  it('has a button only when the text is cut', async () => {
    await show(<IReadMore lines={2}>A long story</IReadMore>)
    const body = () => screen.getByText('A long story')
    const whole = () => screen.getByTestId('ispa-read-more-full', { includeHiddenElements: true })
    await fireEvent(body(), 'layout', height(48))
    await fireEvent(whole(), 'layout', height(48))
    expect(screen.queryByRole('button')).toBeNull()
    await fireEvent(whole(), 'layout', height(96))
    await fireEvent.press(screen.getByRole('button', { name: 'Read more' }))
    expect(body().props.numberOfLines).toBeUndefined()
    await fireEvent.press(screen.getByRole('button', { name: 'Show less' }))
    expect(body().props.numberOfLines).toBe(2)
  })

  it('is readable', async () => {
    await expectAccessible(<IReadMore>Some text</IReadMore>)
  })
})

describe('IStatTile and IStatStrip', () => {
  it('gives a screen reader the full value and marks only a figure that needs someone', async () => {
    const view = await show(<IStatTile label="Revenue" value={128400000} format="currency" currency="USD" previous={100000000} tone="warning" />)
    expect(screen.getByLabelText('$128,400,000')).toHaveTextContent('$128.4M')
    expect(screen.getByText('+28.4%')).toBeTruthy()
    expect(screen.getByTestId('ispa-stat-dot')).toBeTruthy()
    await view.rerender(<IStatTile label="Returns" value={0} tone="warning" />)
    expect(screen.queryByTestId('ispa-stat-dot')).toBeNull()
    await show(<IStatTile label="Revenue" value={1200} format="currency" currency="VND" locale="vi-VN" />)
    expect(screen.getByLabelText('1.200\u00a0₫')).toHaveTextContent('1.200 ₫')
  })

  it('is a button with a press, and shows a block while it loads', async () => {
    const press = jest.fn()
    await show(<IStatTile label="Orders" value={14} loading onPress={press} />)
    await fireEvent.press(screen.getByRole('button'))
    expect(press).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('ispa-stat-skeleton')).toBeTruthy()
    expect(screen.queryByText('14')).toBeNull()
  })

  it('gives its locale to the tiles', async () => {
    await show(
      <IStatStrip locale="de-DE" cols={3}>
        <IStatTile label="Visitors" value={8421} />
        <>
          <IStatTile label="Own" value={8421} locale="en-US" />
        </>
      </IStatStrip>,
    )
    expect(screen.getByText('8.421')).toBeTruthy()
    expect(screen.getByText('8,421')).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        {(['default', 'success', 'warning', 'danger', 'info'] as const).map((tone) => (
          <IStatTile key={tone} label={tone} value={14} delta={-3} tone={tone} badge="Today" meter={40} spark={[1, 4, 2]} />
        ))}
        <IStatStrip cols={4}>
          <IStatTile label="Open" value={12} delta={0} valueTone="success" suffix="orders" />
          <IStatTile label="Paid" value={48} delta={4} valueTone="danger" onPress={none} />
          <IStatTile label="Text" value="n/a" description="No data" loading />
        </IStatStrip>
      </>,
    )
  })
})

describe('IStatistic', () => {
  it('formats a number and leaves other text', async () => {
    await show(
      <>
        <IStatistic title="Basket" value={342000} precision={1} suffix="₫" />
        <IStatistic value="8 to 18" />
      </>,
    )
    expect(screen.getByText('342,000.0')).toBeTruthy()
    expect(screen.getByText('8 to 18')).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(<IStatistic title="Orders" value={12} prefix="~" suffix="today" />)
  })
})

describe('ISteps', () => {
  const items = [{ title: 'Cart' }, { title: 'Payment', description: 'Card' }, { title: 'Delivery' }]

  it('says which steps are finished, current and failed', async () => {
    const view = await show(<ISteps current={1} items={items} />)
    expect(screen.getByLabelText('Completed, Cart')).toBeTruthy()
    expect(screen.getByLabelText('2, Payment, Card').props.accessibilityState).toMatchObject({ selected: true })
    expect(screen.getByLabelText('3, Delivery')).toBeTruthy()
    await view.rerender(<ISteps current={1} status="error" items={items} />)
    expect(screen.getByLabelText('Error, Payment, Card').props.accessibilityState).toMatchObject({ selected: true })
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ISteps current={1} items={items} />
        <ISteps current={1} size="small" status="error" items={items} />
      </>,
    )
  })
})

describe('ITimeline', () => {
  it('colours each dot, and all of them with progress', async () => {
    const list = (progress: boolean) => (
      <ITimeline progress={progress}>
        <ITimelineItem color="success">Placed</ITimelineItem>
        <>
          <ITimelineItem color="#123456">Own</ITimelineItem>
          <ITimelineItem color="url(x)">Unknown</ITimelineItem>
        </>
      </ITimeline>
    )
    const view = await show(list(false))
    expect(styleOf('ispa-timeline-dot').map((style) => style.backgroundColor)).toEqual([lightColors.success, '#123456', lightColors.info])
    await view.rerender(list(true))
    expect(styleOf('ispa-timeline-dot').map((style) => style.backgroundColor)).toEqual(Array(3).fill(lightColors.primary))
  })

  it('is readable', async () => {
    await expectAccessible(
      <ITimeline>
        <ITimelineItem>Placed</ITimelineItem>
        <ITimelineItem color="gray">Delivery</ITimelineItem>
      </ITimeline>,
    )
  })
})

describe('IUsageMeter', () => {
  it('never runs past the limit and warns in words', async () => {
    const meter = (value: number) => <IUsageMeter label="Seats" max={10} segments={[{ label: 'In use', value }, { label: 'Invited', value: 1 }]} />
    const view = await show(meter(3))
    expect(screen.queryByText('Almost at the limit')).toBeNull()
    await view.rerender(meter(7))
    expect(screen.getByLabelText('Seats').props.accessibilityValue).toEqual({ min: 0, max: 10, now: 8, text: '8 of 10 used. Almost at the limit' })
    await view.rerender(meter(19))
    expect(screen.getByLabelText('Seats').props.accessibilityValue).toMatchObject({ now: 10, text: '20 of 10 used. Limit reached' })
    expect(styleOf('ispa-usage-segment').map((style) => style.width)).toEqual(['95%', '5%'])
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IUsageMeter label="Storage" unit="GB" max={50} segments={[{ label: 'Photos', value: 18, color: 'info' }]} />
        <IUsageMeter max={10} segments={[{ label: 'Seats', value: 9 }]} />
        <IUsageMeter label="Emails" max={10} segments={[{ label: 'Sent', value: 10 }]} />
      </>,
    )
  })
})
