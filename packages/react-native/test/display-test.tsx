import { act, fireEvent, screen } from '@testing-library/react-native'
import { AccessibilityInfo, StyleSheet, Text } from 'react-native'
import { IActionBar } from '../src/components/i-action-bar'
import { IAlert } from '../src/components/i-alert'
import { IAttentionStrip } from '../src/components/i-attention-strip'
import { IAvatar } from '../src/components/i-avatar'
import { IAvatarGroup } from '../src/components/i-avatar-group'
import { IBadge } from '../src/components/i-badge'
import { IBadgeCount } from '../src/components/i-badge-count'
import { IButton } from '../src/components/i-button'
import { ICard } from '../src/components/i-card'
import { IDivider } from '../src/components/i-divider'
import { IEmpty } from '../src/components/i-empty'
import { IProgress } from '../src/components/i-progress'
import { IResult } from '../src/components/i-result'
import { ISkeleton } from '../src/components/i-skeleton'
import { ISpin } from '../src/components/i-spin'
import { ITag } from '../src/components/i-tag'
import { expectAccessible, show } from './harness'

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())
const settle = () => act(async () => jest.advanceTimersByTime(1000))
/** A press as the finger gives it: an event that a handler can cancel. */
const touch = (cancelled = false) => ({ isDefaultPrevented: () => cancelled })

describe('action bar', () => {
  it('says what waits and is gone when closed', async () => {
    const view = await show(<IActionBar />)
    expect(screen.queryByText('You have unsaved changes')).toBeNull()
    await view.rerender(<IActionBar open variant="bulk" count={3} actions={<IButton>Delete</IButton>} />)
    expect(screen.getByText('3 selected')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy()
    await view.rerender(<IActionBar variant="bulk" count={3} />)
    await settle()
    expect(screen.queryByText('3 selected', { includeHiddenElements: true })).toBeNull()
  })

  it('is accessible', async () => {
    await expectAccessible(<><IActionBar open actions={<IButton variant="primary">Save</IButton>} /><IActionBar open variant="bulk" count={2} /></>)
  })
})

describe('alert', () => {
  it('goes away when dismissed, and stays when the app decides', async () => {
    const onDismiss = jest.fn()
    const view = await show(<IAlert dismissible onDismiss={onDismiss}>Saved</IAlert>)
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }))
    await settle()
    expect(onDismiss).toHaveBeenCalled()
    expect(screen.queryByText('Saved')).toBeNull()
    await view.rerender(<IAlert dismissible open>Held</IAlert>)
    await settle()
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }))
    await settle()
    expect(screen.getByText('Held')).toBeTruthy()
  })

  it('tells VoiceOver at once only when the person must act', async () => {
    const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')
    say.mockClear()
    await show(<><IAlert variant="info">News</IAlert><IAlert variant="error" title="Payment">Declined</IAlert></>)
    expect(say.mock.calls).toEqual([['Payment. Declined']])
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(
      <>
        {['default', 'info', 'success', 'warning', 'danger', 'none'].map((variant) => <IAlert key={variant} variant={variant} accent dismissible>{variant}</IAlert>)}
        <IAlert variant="warning" title="Low stock" action={<IButton size="sm">Restock</IButton>}>Three products.</IAlert>
      </>,
    )
  })
})

describe('attention strip', () => {
  const items = [
    { key: 'posts_pending', count: 2 },
    { key: 'none', count: 0, label: 'Nothing' },
    { key: 'orders', count: 9, label: 'Orders', onAction: jest.fn() },
    { key: 'setup', count: true, label: 'Setup', tone: 'danger' as const, action: 'Set up', onAction: jest.fn() },
  ]

  it('shows what waits, danger first, and at most max rows', async () => {
    await show(<IAttentionStrip items={items} />)
    const drawn = JSON.stringify(screen.toJSON())
    expect(drawn.indexOf('"Setup"')).toBeLessThan(drawn.indexOf('"Orders"'))
    expect(drawn.indexOf('"Orders"')).toBeLessThan(drawn.indexOf('"Posts pending"'))
    expect(screen.queryByText('Nothing')).toBeNull()
    expect(screen.getByText('3')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Set up' }))
    expect(items[3]!.onAction).toHaveBeenCalled()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('draws nothing without such a row', async () => {
    await show(<IAttentionStrip items={[items[1]!]} />)
    expect(screen.toJSON()?.toString() ?? '').not.toContain('attention')
    expect(screen.queryByText('Needs attention')).toBeNull()
  })

  it('is accessible', async () => {
    await expectAccessible(<IAttentionStrip items={items} />)
  })
})

describe('avatar', () => {
  it('is named by alt and falls back when the picture fails', async () => {
    const onError = jest.fn()
    await show(<IAvatar src="https://example.test/a.png" alt="Lan Tran" onError={onError} testID="a">LT</IAvatar>)
    expect(screen.getByRole('image', { name: 'Lan Tran' })).toBeTruthy()
    expect(screen.queryByText('LT')).toBeNull()
    await fireEvent(screen.getByTestId('a').children[0] as never, 'error')
    expect(onError).toHaveBeenCalled()
    expect(screen.getByText('LT')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<><IAvatar alt="Guest" size="sm" /><IAvatar size="lg" shape="square">HQ</IAvatar><IAvatar size={72}>MV</IAvatar></>)
  })
})

describe('avatar group', () => {
  const items = ['Lan Tran', 'Minh Vo', 'An Le', 'Binh Pham', 'Chi Do', 'Dung Ho'].map((name) => ({ name }))

  it('counts the people it does not show and names them', async () => {
    await show(<IAvatarGroup items={items} max={4} />)
    expect(screen.getByRole('image', { name: 'Lan Tran' })).toBeTruthy()
    expect(screen.getByText('LT')).toBeTruthy()
    expect(screen.queryByRole('image', { name: 'Chi Do' })).toBeNull()
    expect(screen.getByRole('image', { name: '2 more: Chi Do, Dung Ho' })).toBeTruthy()
    expect(screen.getByText('+2')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<><IAvatarGroup items={items} /><IAvatarGroup items={items} size="small" max={2} /></>)
  })
})

describe('badge', () => {
  it('asks to be removed and stays until the app takes it away', async () => {
    const onDismiss = jest.fn()
    await show(<IBadge dismissible onDismiss={onDismiss}>In stock</IBadge>)
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }))
    expect(onDismiss).toHaveBeenCalled()
    expect(screen.getByText('In stock')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<>{['default', 'primary', 'secondary', 'success', 'warning', 'danger', 'info', 'none', 'constructor'].map((variant) => <IBadge key={variant} variant={variant} dot dismissible>{variant}</IBadge>)}</>)
  })
})

describe('badge count', () => {
  it('caps a large count and hides zero', async () => {
    const view = await show(<IBadgeCount count={250}><Text>Inbox</Text></IBadgeCount>)
    expect(screen.getByText('99+')).toBeTruthy()
    await view.rerender(<IBadgeCount count="0" />)
    expect(screen.queryByText('0')).toBeNull()
    await view.rerender(<IBadgeCount count={0} showZero />)
    expect(screen.getByText('0')).toBeTruthy()
    await view.rerender(<IBadgeCount dot label="New messages"><Text>Mail</Text></IBadgeCount>)
    expect(screen.getByLabelText('New messages')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<><IBadgeCount count={12}><IButton>Inbox</IButton></IBadgeCount><IBadgeCount count="new" /><IBadgeCount status="processing" text="Packing" /></>)
  })
})

describe('card', () => {
  it('shows a loading status in place of the content', async () => {
    const view = await show(<ICard title="Delivery" extra="Edit" loading>Address</ICard>)
    expect(screen.queryByText('Address')).toBeNull()
    expect(screen.getByLabelText('Loading')).toBeTruthy()
    await view.rerender(<ICard title="Delivery">Address</ICard>)
    expect(screen.getByText('Address')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<><ICard title="Delivery" extra="Edit">Address</ICard><ICard size="small" bordered={false}>Body</ICard></>)
  })
})

describe('divider', () => {
  it('keeps its text readable and puts it near the side asked for', async () => {
    await show(<IDivider orientation="left" testID="d">Older orders</IDivider>)
    expect(screen.getByText('Older orders')).toBeTruthy()
    const [before, , after] = screen.getByTestId('d').children as never as Array<{ props: { style: object } }>
    expect(StyleSheet.flatten(before!.props.style)).toEqual({ width: 24 })
    expect(StyleSheet.flatten(after!.props.style)).toEqual({ flex: 1 })
  })

  it('is accessible', async () => {
    await expectAccessible(<><IDivider /><IDivider dashed>or</IDivider><IDivider type="vertical" dashed /></>)
  })
})

describe('empty', () => {
  it('has a title of its own when given none, and offers the action', async () => {
    const onPress = jest.fn()
    await show(<IEmpty action={<IButton onPress={onPress}>Add</IButton>} />)
    expect(screen.getByText('Nothing here yet')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }))
    expect(onPress).toHaveBeenCalled()
  })

  it('is accessible', async () => {
    await expectAccessible(<><IEmpty title="No orders" description="Orders show here." /><IEmpty simple /></>)
  })
})

describe('progress', () => {
  it('gives a screen reader the clamped value', async () => {
    const view = await show(<IProgress percent={135} label="Upload" />)
    expect(screen.getByRole('progressbar', { name: 'Upload' }).props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100, text: '100%' })
    await view.rerender(<IProgress percent={NaN} type="circle" />)
    expect(screen.getByRole('progressbar', { name: 'Progress' }).props.accessibilityValue.now).toBe(0)
  })

  it('is accessible', async () => {
    await expectAccessible(<><IProgress percent={35} /><IProgress percent={62} status="exception" /><IProgress percent={68} type="circle" /><IProgress percent={100} type="circle" size="small" /></>)
  })
})

describe('result', () => {
  it('reads the outcome as a heading', async () => {
    await show(<IResult status="404" title="Page not found" extra={<IButton>Home</IButton>}>It was removed.</IResult>)
    expect(screen.getByRole('header', { name: 'Page not found' })).toBeTruthy()
    expect(screen.getByText('It was removed.')).toBeTruthy()
  })

  it('is accessible', async () => {
    await expectAccessible(<>{(['success', 'error', 'info', 'warning', '500'] as const).map((status) => <IResult key={status} status={status} title={status} subTitle="One line">Detail</IResult>)}</>)
  })
})

describe('skeleton', () => {
  it('is one busy status until the content is there', async () => {
    const view = await show(<ISkeleton avatar><Text>Article</Text></ISkeleton>)
    expect(screen.getByLabelText('Loading').props.accessibilityState).toEqual({ busy: true })
    await view.rerender(<ISkeleton loading={false}><Text>Article</Text></ISkeleton>)
    expect(screen.getByText('Article')).toBeTruthy()
    expect(screen.queryByLabelText('Loading')).toBeNull()
  })

  it('is accessible', async () => {
    await expectAccessible(<><ISkeleton avatar /><ISkeleton lines={1} active={false} /></>)
  })
})

describe('spin', () => {
  it('hides the content from fingers and screen readers while it spins', async () => {
    const view = await show(<ISpin tip="Updating"><Text>Prices</Text></ISpin>)
    expect(screen.queryByText('Prices')).toBeNull()
    expect(screen.getByLabelText('Updating')).toBeTruthy()
    await view.rerender(<ISpin spinning={false}><Text>Prices</Text></ISpin>)
    expect(screen.getByText('Prices')).toBeTruthy()
    expect(screen.queryByLabelText('Loading')).toBeNull()
  })

  it('is accessible', async () => {
    await expectAccessible(<><ISpin size="sm" /><ISpin size="large" tip="Fetching" /><ISpin><Text style={{ color: '#64748b' }}>Body</Text></ISpin></>)
  })
})

describe('tag', () => {
  it('closes itself unless the app prevents it', async () => {
    const onClose = jest.fn()
    const view = await show(<ITag closable onClose={onClose}>Hanoi</ITag>)
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }), touch(true))
    expect(screen.getByText('Hanoi')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }), touch())
    expect(screen.queryByText('Hanoi')).toBeNull()
    expect(onClose).toHaveBeenCalledTimes(2)
    await view.unmount()
  })

  it('puts black or white on a colour of its own and ignores what it cannot read', async () => {
    await show(<><ITag color="#1e3a8a">Dark</ITag><ITag color="#facc15">Light</ITag><ITag color="tomato">Named</ITag></>)
    const ink = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).color
    expect([ink('Dark'), ink('Light'), ink('Named')]).toEqual(['#ffffff', '#000000', '#0f172a'])
  })

  it('is accessible', async () => {
    await expectAccessible(<>{['default', 'success', 'processing', 'warning', 'error', 'magenta', 'red', 'volcano', 'orange', 'gold', 'lime', 'green', 'cyan', 'blue', 'geekblue', 'purple', 'pink', 'none', '#1e3a8a'].map((color) => <ITag key={color} color={color} closable>{color}</ITag>)}</>)
  })
})
