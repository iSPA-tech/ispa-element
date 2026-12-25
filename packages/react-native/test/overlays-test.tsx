import { act, fireEvent, screen } from '@testing-library/react-native'
import { AccessibilityInfo, StatusBar, StyleSheet, Text, View } from 'react-native'
import { IButton } from '../src/components/i-button'
import { IDrawer } from '../src/components/i-drawer'
import { ILightbox } from '../src/components/i-lightbox'
import { IModal } from '../src/components/i-modal'
import { IPopconfirm } from '../src/components/i-popconfirm'
import { IPopover } from '../src/components/i-popover'
import { IToaster, toast } from '../src/components/i-toast'
import { ITooltip } from '../src/components/i-tooltip'
import { expectAccessible, show } from './harness'

const tick = (ms = 1000) => act(async () => void jest.advanceTimersByTime(ms))
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

beforeEach(() => {
  jest.useFakeTimers()
  // Anchored panels show after their control is measured.
  jest.spyOn(View.prototype as unknown as { measureInWindow: (done: (...place: number[]) => void) => void }, 'measureInWindow').mockImplementation((done) => done(20, 300, 120, 48))
})
afterEach(async () => {
  await act(async () => toast.destroy())
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('IModal', () => {
  it('asks to close, keeps OK busy and leaves the mask alone when told to', async () => {
    const close = jest.fn()
    let finish = () => {}
    const ok = jest.fn(() => new Promise<void>((done) => (finish = done)))
    const view = await show(<IModal open title="Rename" onClose={close} onOk={ok}>Body</IModal>)
    await press('OK')
    await press('OK')
    expect(ok).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'OK' })).toHaveAccessibilityValue({ text: 'Loading' })
    await act(async () => finish())
    await press('Close')
    await press('Cancel')
    await fireEvent.press(screen.getByTestId('ispa-modal-mask', { includeHiddenElements: true }))
    expect(close).toHaveBeenCalledTimes(3)
    await view.rerender(<IModal open title="Rename" onClose={close} maskClosable={false}>Body</IModal>)
    await fireEvent.press(screen.getByTestId('ispa-modal-mask', { includeHiddenElements: true }))
    expect(close).toHaveBeenCalledTimes(3)
  })

  it('tells when it has opened and closed', async () => {
    const after = jest.fn()
    const view = await show(<IModal open footer={null} onAfterOpenChange={after}>Body</IModal>)
    await tick()
    expect(after).toHaveBeenLastCalledWith(true)
    expect(screen.queryByRole('button', { name: 'OK' })).toBeNull()
    await view.rerender(<IModal open={false} footer={null} onAfterOpenChange={after}>Body</IModal>)
    await tick()
    expect(after).toHaveBeenLastCalledWith(false)
    expect(screen.queryByText('Body')).toBeNull()
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await expectAccessible(<IModal open title="Rename">Body</IModal>)
  })
})

describe('IDrawer', () => {
  it('asks to close with its button and its dark area', async () => {
    const close = jest.fn()
    const view = await show(<IDrawer open title="Order" placement="right" onClose={close} footer={<IButton>Done</IButton>}>Body</IDrawer>)
    await press('Close')
    await fireEvent.press(screen.getByTestId('ispa-scrim', { includeHiddenElements: true }))
    expect(close).toHaveBeenCalledTimes(2)
    await view.rerender(<IDrawer open title="Order" onClose={close} maskClosable={false} closable={false}>Body</IDrawer>)
    await fireEvent.press(screen.getByTestId('ispa-scrim', { includeHiddenElements: true }))
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('is readable', async () => {
    jest.useRealTimers()
    for (const placement of ['bottom', 'left', 'top'] as const) {
      await expectAccessible(<IDrawer open placement={placement} title="Order" extra={<Text>New</Text>} footer={<IButton>Done</IButton>}>Body</IDrawer>)
    }
  })
})

describe('IPopover', () => {
  it('opens beside its control on a press and closes on a press outside', async () => {
    const own = jest.fn()
    const change = jest.fn()
    await show(
      <IPopover title="Delivery" content="Same day." onOpenChange={change}>
        <IButton onPress={own}>When?</IButton>
      </IPopover>,
    )
    expect(screen.queryByText('Same day.')).toBeNull()
    await press('When?')
    expect(own).toHaveBeenCalled()
    expect(screen.getByText('Same day.')).toBeTruthy()
    await fireEvent.press(screen.getByTestId('ispa-outside', { includeHiddenElements: true }))
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await expectAccessible(
      <IPopover open title="Delivery" content="Same day.">
        <IButton>When?</IButton>
      </IPopover>,
    )
  })
})

describe('ITooltip', () => {
  it('opens on a long press, leaves the press alone and goes by itself', async () => {
    const own = jest.fn()
    const change = jest.fn()
    await show(
      <ITooltip title="Copy the link" onOpenChange={change}>
        <IButton onPress={own}>Copy</IButton>
      </ITooltip>,
    )
    const button = screen.getByRole('button', { name: 'Copy' })
    expect(button.props.accessibilityHint).toBe('Copy the link')
    await fireEvent.press(button)
    expect(own).toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    await fireEvent(button, 'longPress')
    expect(screen.getByText('Copy the link', { includeHiddenElements: true })).toBeTruthy()
    await tick(3000)
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await expectAccessible(
      <ITooltip open title="Copy the link">
        <IButton>Copy</IButton>
      </ITooltip>,
    )
  })
})

describe('IPopconfirm', () => {
  it('waits for the answer and then closes', async () => {
    let finish = () => {}
    const confirm = jest.fn(() => new Promise<void>((done) => (finish = done)))
    const cancel = jest.fn()
    const change = jest.fn()
    await show(
      <IPopconfirm title="Remove?" okText="Remove" onConfirm={confirm} onCancel={cancel} onOpenChange={change}>
        <IButton>Remove item</IButton>
      </IPopconfirm>,
    )
    await press('Remove item')
    await press('Remove')
    await press('Remove')
    await press('Cancel')
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(cancel).not.toHaveBeenCalled()
    await act(async () => finish())
    await tick()
    expect(change.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByText('Remove?')).toBeNull()
    await press('Remove item')
    await press('Cancel')
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await expectAccessible(
      <IPopconfirm open danger title="Remove?" description="You can add it again.">
        <IButton>Remove item</IButton>
      </IPopconfirm>,
    )
  })
})

describe('ILightbox', () => {
  const items = [
    { src: 'data:image/png;base64,a', alt: 'Sunrise', caption: 'June' },
    { src: 'data:image/png;base64,b', alt: 'Dusk' },
  ]

  it('opens a picture, turns both ways round the ends and closes', async () => {
    const change = jest.fn()
    const closed = jest.fn()
    await show(<ILightbox items={items} onIndexChange={change} onClose={closed} />)
    await press('Sunrise')
    const stage = () => screen.getByTestId('ispa-lightbox-stage')
    expect(stage()).toHaveAccessibilityValue({ text: '1 of 2' })
    await fireEvent(stage(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    await tick()
    expect(change).toHaveBeenLastCalledWith(1)
    expect(stage().props.accessibilityLabel).toBe('Dusk')
    await press('Zoom')
    expect(screen.getByRole('button', { name: 'Zoom' }).props.accessibilityState.selected).toBe(true)
    await press('Close')
    await tick()
    expect(change).toHaveBeenLastCalledWith(null)
    expect(closed).toHaveBeenCalled()
  })

  it('makes the clock of the phone light on the black, and gives its colour back', async () => {
    const style = jest.spyOn(StatusBar, 'pushStackEntry')
    const back = jest.spyOn(StatusBar, 'popStackEntry')
    const { unmount } = await show(<ILightbox items={items} index={0} />)
    expect(style).toHaveBeenCalledWith(expect.objectContaining({ barStyle: 'light-content' }))
    await unmount()
    expect(back).toHaveBeenCalled()
  })

  it('shows that a picture is loading, then the picture, or that it failed', async () => {
    await show(<ILightbox items={items.slice(0, 1)} index={0} />)
    const picture = () => screen.getByTestId('ispa-lightbox-picture', { includeHiddenElements: true })
    const loading = () => screen.queryByTestId('ispa-lightbox-loading', { includeHiddenElements: true })
    const failed = () => screen.queryByTestId('ispa-lightbox-failed', { includeHiddenElements: true })
    expect(loading()).toBeTruthy()
    await fireEvent(picture(), 'load')
    expect(loading()).toBeNull()
    expect(failed()).toBeNull()
    await fireEvent(picture(), 'error')
    expect(loading()).toBeNull()
    expect(failed()).toBeTruthy()
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await expectAccessible(<ILightbox items={items} index={0} />)
  })
})

describe('toast', () => {
  it('leaves by itself, waits for a finger and runs its action', async () => {
    const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')
    const undo = jest.fn()
    await show(<IToaster />)
    await act(async () => void toast.success('Saved'))
    expect(say).toHaveBeenCalledWith('Saved')
    await fireEvent(screen.getByTestId('ispa-toast'), 'touchStart')
    await tick(5000)
    expect(screen.getByText('Saved')).toBeTruthy()
    await fireEvent(screen.getByTestId('ispa-toast'), 'touchEnd')
    await tick(3000)
    await tick()
    expect(screen.queryByText('Saved')).toBeNull()
    await act(async () => void toast.info({ content: 'Archived', action: { label: 'Undo', onPress: undo } }))
    await press('Undo')
    await tick()
    expect(undo).toHaveBeenCalled()
    expect(screen.queryByText('Archived')).toBeNull()
  })

  it('keeps its insets free, and stays when they change', async () => {
    const space = () => {
      let view = screen.getByTestId('ispa-toast').parent
      while (view && StyleSheet.flatten(view.props.style)?.paddingBottom === undefined) view = view.parent
      return StyleSheet.flatten(view?.props.style).paddingBottom
    }
    const { rerender } = await show(<IToaster />)
    await act(async () => void toast.info('Saved', 0))
    expect(space()).toBe(34 + 12)
    await rerender(<IToaster insets={{ bottom: 60 }} />)
    expect(space()).toBe(34 + 60 + 12)
  })

  it('follows a promise', async () => {
    await show(<IToaster />)
    let finish = (_: number) => {}
    await act(async () => void toast.promise(new Promise<number>((done) => (finish = done)), { loading: 'Importing', success: (n) => `${n} imported`, error: 'Failed' }))
    await tick(10000)
    expect(screen.getByText('Importing')).toBeTruthy()
    await act(async () => finish(24))
    expect(screen.queryByText('Importing')).toBeNull()
    expect(screen.getByText('24 imported')).toBeTruthy()
  })

  it('is drawn once, in the open dialog, and nowhere without a toaster', async () => {
    const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')
    say.mockClear()
    const ui = (open: boolean, toaster: boolean) => (
      <>
        {toaster && <IToaster />}
        <IModal open={open} title="Rename">Body</IModal>
      </>
    )
    const view = await show(ui(false, false))
    await act(async () => void toast.error('Not saved', 0))
    await view.rerender(ui(true, false))
    expect(screen.queryByText('Not saved')).toBeNull()
    await view.rerender(ui(true, true))
    expect(screen.getAllByText('Not saved')).toHaveLength(1)
    await view.rerender(ui(false, true))
    await tick()
    expect(screen.getAllByText('Not saved')).toHaveLength(1)
    expect(say).toHaveBeenCalledTimes(1)
  })

  it('is readable', async () => {
    jest.useRealTimers()
    await act(async () => {
      for (const kind of ['success', 'error', 'warning', 'loading'] as const) toast[kind](kind, 0)
      toast.info({ content: 'Archived', duration: 0, action: { label: 'Undo' } })
    })
    await expectAccessible(<IToaster />)
  })
})
