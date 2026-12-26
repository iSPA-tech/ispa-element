import { fireEvent, screen } from '@testing-library/react-native'
import { PanResponder, StyleSheet, Text, type PanResponderCallbacks } from 'react-native'
import { IButton } from '../src/components/i-button'
import { IFormItem } from '../src/components/i-form-item'
import { IInput } from '../src/components/i-input'
import { useIspaConfig } from '../src/config'
import { placeBeside } from '../src/foundation/anchored'
import { createDrag, type Drag } from '../src/foundation/drag'
import { countText, formatFigure, weekStart } from '../src/intl'
import { createTheme } from '../src/theme/theme'
import { contrastRatio } from '@ispa-tech/element-core/color'
import { expectAccessible, show } from './harness'

describe('theme', () => {
  it.each(['#ffd400', '#ffffff', '#000000', '#7a1fff', '#0f0'])('stays readable with the primary colour %s', (primary) => {
    for (const dark of [false, true]) {
      const { colors } = createTheme(dark, { primary })
      expect(contrastRatio(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(colors.primaryInk, colors.surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(colors.primaryInk, colors.bg)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('asks the app for its texts and fills them in', async () => {
    const Texts = () => {
      const { t } = useIspaConfig()
      return (
        <Text>
          {t('ispa.x', 'Page {n} of {total}', { n: 2, total: 9 })}, {t('ispa.y', 'Close')}
        </Text>
      )
    }
    await show(<Texts />, { t: (key, fallback) => (key === 'ispa.x' ? 'Trang {n} / {total}' : fallback) })
    expect(screen.getByText('Trang 2 / 9, Close')).toBeTruthy()
  })
})

describe('Vietnamese', () => {
  const Texts = () => {
    const { t } = useIspaConfig()
    return <Text>{[t('ispa.modal.close', 'Close'), t('ispa.modal.ok', 'OK'), t('ispa.lightbox.counter', '{n} of {total}', { n: 1, total: 3 }), t('app.own', 'Own')].join('|')}</Text>
  }
  it('comes with the locale, and the texts of the app go before it', async () => {
    await show(<Texts />, { locale: 'vi-VN' })
    expect(screen.getByText('Đóng|Đồng ý|1 trên 3|Own')).toBeTruthy()
    await show(<Texts />, { locale: 'vi', t: (key, fallback) => (key === 'ispa.modal.ok' ? 'Vâng' : fallback) })
    expect(screen.getByText('Đóng|Vâng|1 trên 3|Own')).toBeTruthy()
  })
  it('does not come with the language of the device', async () => {
    await show(<Texts />, { locale: undefined })
    expect(screen.getByText('Close|OK|1 of 3|Own')).toBeTruthy()
  })
})

describe('intl', () => {
  it('knows the first day of the week without help from the engine', () => {
    const prototype = Intl.Locale.prototype as any
    const own = Object.getOwnPropertyDescriptor(prototype, 'getWeekInfo')!
    const locales = ['vi-VN', 'en-US', 'en', 'en-GB', 'pt', 'pt-PT', 'ar-EG', 'ar-AE', 'ja', 'zh-Hant-TW', 'de']
    const expected = locales.map(weekStart)
    delete prototype.getWeekInfo
    try {
      expect(locales.map(weekStart)).toEqual(expected)
    } finally {
      Object.defineProperty(prototype, 'getWeekInfo', own)
    }
  })

  it('shortens a large number without help from the engine', () => {
    const vnd = { locale: 'vi-VN', format: 'currency', fractionDigits: 0, currency: 'VND' }
    const usd = { ...vnd, locale: 'en-US', currency: 'USD' }
    const plain = (text: string) => text.replace(/\s/g, ' ')
    expect(formatFigure(1_284_000, usd, true)).toBe('$1.3M')
    const Own = Intl.NumberFormat
    const spy = jest.spyOn(Intl, 'NumberFormat').mockImplementation(((locale: string, { notation: _, ...options }: Intl.NumberFormatOptions = {}) => new Own(locale, options)) as never)
    expect(formatFigure(1_284_000, usd, true)).toBe('$1.3M')
    expect(formatFigure(-2_000_000_000, usd, true)).toBe('-$2B')
    expect(plain(formatFigure(1_284_000, vnd, true))).toBe('1,3 Tr ₫')
    expect(plain(formatFigure(1_284_000, { ...vnd, locale: 'fr-FR' }, true))).toBe('1 284 000 ₫')
    expect(plain(formatFigure(1_284_000, vnd, false))).toBe('1.284.000 ₫')
    spy.mockRestore()
  })

  it('counts characters as a person does', () => {
    expect(countText('Vương')).toBe(5)
    expect(countText('Vương'.normalize('NFD'))).toBe(5)
  })
})

describe('IButton', () => {
  it('is pressed, and not when it is busy or disabled', async () => {
    const press = jest.fn()
    const view = await show(<IButton onPress={press}>Save</IButton>)
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(press).toHaveBeenCalledTimes(1)
    await view.rerender(<IButton onPress={press} loading>Save</IButton>)
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAccessibilityValue({ text: 'Loading' })
    await view.rerender(<IButton onPress={press} disabled>Save</IButton>)
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(press).toHaveBeenCalledTimes(1)
  })

  it('has a target for a finger in every size', async () => {
    await show(<IButton size="xs" onPress={() => {}}>Edit</IButton>)
    expect(StyleSheet.flatten(screen.getByRole('button').props.style)).toMatchObject({ minWidth: 48, minHeight: 48 })
  })

  it('is readable', async () => {
    const variants = ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info', 'link', 'text', 'dashed'] as const
    await expectAccessible(
      <>
        {variants.map((variant) => (
          <IButton key={variant} variant={variant}>{variant}</IButton>
        ))}
        {variants.map((variant) => (
          <IButton key={variant} variant={variant} danger>{variant}</IButton>
        ))}
        {variants.map((variant) => (
          <IButton key={variant} variant={variant} done>{variant}</IButton>
        ))}
      </>,
    )
  })
})

describe('IInput', () => {
  it('keeps its own text or shows the one of the app', async () => {
    const change = jest.fn()
    const view = await show(<IInput label="Name" defaultValue="A" onChange={change} />)
    await fireEvent.changeText(screen.getByLabelText('Name'), 'AB')
    expect(change).toHaveBeenLastCalledWith('AB')
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('AB')
    await view.rerender(<IInput label="Name" value="fixed" onChange={change} />)
    await fireEvent.changeText(screen.getByLabelText('Name'), 'other')
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('fixed')
  })

  it('is empty again when the app takes its text back with undefined, as a form does that is reset', async () => {
    const view = await show(<IInput label="Name" value={undefined} />)
    await fireEvent.changeText(screen.getByLabelText('Name'), 'An')
    await view.rerender(<IInput label="Name" value="An" />)
    await view.rerender(<IInput label="Name" value={undefined} />)
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('')
  })

  it('clears, counts and searches', async () => {
    const search = jest.fn()
    await show(<IInput label="Find" type="search" allowClear showCount maxLength={9} defaultValue="Vương" onSearch={search} />)
    expect(screen.getByText('5 / 9')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Search' }))
    expect(search).toHaveBeenLastCalledWith('Vương')
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }))
    expect(search).toHaveBeenLastCalledWith('')
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('shows a password', async () => {
    await show(<IInput label="Password" type="password" />)
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true)
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }))
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false)
  })

  it('takes its name and its message from the form item', async () => {
    await show(
      <IFormItem label="Email" required error="Not an address">
        <IInput />
      </IFormItem>,
    )
    const input = screen.getByLabelText('Email')
    expect(input.props.accessibilityHint).toBe('Not an address')
    expect(screen.getByRole('alert')).toHaveTextContent('Not an address')
    // The label is not read twice.
    expect(screen.getByText('* Email', { includeHiddenElements: true }).props.accessible).toBe(false)
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <IFormItem label="Email" required error="Not an address" extra="We never share it"><IInput defaultValue="a@b" allowClear showCount /></IFormItem>
        <IFormItem label="Site" status="warning" help="Without the protocol"><IInput addonBefore="https://" placeholder="example.com" /></IFormItem>
        <IInput label="Find" type="search" suffix="km" prefix="~" />
      </>,
    )
  })
})

describe('a floating panel', () => {
  const room = { x: 8, y: 60, width: 374, height: 740 }
  const size = { width: 200, height: 100 }
  it('stays on the screen and changes sides', () => {
    expect(placeBeside({ x: 100, y: 400, width: 100, height: 48 }, size, room, 'bottom', 8)).toEqual({ x: 50, y: 456 })
    expect(placeBeside({ x: 100, y: 740, width: 100, height: 48 }, size, room, 'bottom', 8)).toEqual({ x: 50, y: 632 })
    expect(placeBeside({ x: 0, y: 70, width: 40, height: 48 }, size, room, 'top', 8)).toEqual({ x: 8, y: 126 })
    expect(placeBeside({ x: 300, y: 400, width: 60, height: 48 }, size, room, 'right', 8)).toEqual({ x: 92, y: 374 })
    expect(placeBeside({ x: 100, y: 400, width: 260, height: 48 }, size, room, 'bottomStart', 8, true)).toEqual({ x: 160, y: 456 })
  })
})

describe('a drag', () => {
  const at = (dx: number, dy = 0) => ({ dx, dy }) as never
  function sideways() {
    let config: PanResponderCallbacks = {}
    jest.spyOn(PanResponder, 'create').mockImplementationOnce((given) => ((config = given), { panHandlers: {} } as ReturnType<typeof PanResponder.create>))
    const drag = { starts: jest.fn((g) => Math.abs(g.dx) > 6), onMove: jest.fn(), onEnd: jest.fn(), onCancel: jest.fn() } satisfies Drag
    createDrag(drag)
    return { drag, touch: config as Required<PanResponderCallbacks> }
  }
  const event = {} as never

  it('takes the touch at its start, because a Modal asks nobody again later', () => {
    const { drag, touch } = sideways()
    expect(touch.onStartShouldSetPanResponder(event, at(0))).toBe(true)
    touch.onPanResponderGrant(event, at(0))
    expect(touch.onShouldBlockNativeResponder(event, at(0))).toBe(false)
    touch.onPanResponderMove(event, at(3))
    expect(touch.onPanResponderTerminationRequest(event, at(3))).toBe(true)
    expect(drag.onMove).not.toHaveBeenCalled()
    touch.onPanResponderMove(event, at(12))
    expect(touch.onPanResponderTerminationRequest(event, at(12))).toBe(false)
    touch.onPanResponderRelease(event, at(40))
    expect(drag.onMove).toHaveBeenCalledTimes(1)
    expect(drag.onEnd).toHaveBeenCalledTimes(1)
  })

  it('does nothing for a tap, and goes back when a list takes the finger', () => {
    const { drag, touch } = sideways()
    touch.onPanResponderGrant(event, at(0))
    touch.onPanResponderRelease(event, at(1))
    expect(drag.onEnd).not.toHaveBeenCalled()
    touch.onPanResponderGrant(event, at(0))
    touch.onPanResponderMove(event, at(2, 30))
    touch.onPanResponderTerminate(event, at(2, 30))
    expect(drag.onCancel).not.toHaveBeenCalled()
    touch.onPanResponderGrant(event, at(0))
    touch.onPanResponderMove(event, at(20))
    touch.onPanResponderTerminate(event, at(20))
    expect(drag.onCancel).toHaveBeenCalledTimes(1)
  })

  it('goes on from a button inside', () => {
    const { drag, touch } = sideways()
    expect(touch.onMoveShouldSetPanResponder(event, at(4))).toBe(false)
    expect(touch.onMoveShouldSetPanResponder(event, at(9))).toBe(true)
    touch.onPanResponderGrant(event, at(0))
    touch.onPanResponderMove(event, at(1))
    expect(drag.onMove).toHaveBeenCalledTimes(1)
  })
})
