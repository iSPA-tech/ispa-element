import { contrastRatio } from '@ispa-tech/element-core/color'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { PanResponder, StyleSheet, type PanResponderCallbacks } from 'react-native'
import { ICheckbox, ICheckboxGroup } from '../src/components/i-checkbox'
import { IChipGroup } from '../src/components/i-chip-group'
import { ICollapse } from '../src/components/i-collapse'
import { IFormItem } from '../src/components/i-form-item'
import { IPagination } from '../src/components/i-pagination'
import { IRadio, IRadioGroup } from '../src/components/i-radio'
import { IRate } from '../src/components/i-rate'
import { ISegmented } from '../src/components/i-segmented'
import { ISlider } from '../src/components/i-slider'
import { ISwitch } from '../src/components/i-switch'
import { ITabs } from '../src/components/i-tabs'
import { IToggleButton } from '../src/components/i-toggle-button'
import { createTheme } from '../src/theme/theme'
import { expectAccessible, show } from './harness'

const options = [
  { value: 'a', label: 'One' },
  { value: 'b', label: 'Two' },
  { value: 'c', label: 'Three' },
  { value: 'd', label: 'Four', disabled: true },
]
const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 48 } } })
const action = (actionName: string) => ({ nativeEvent: { actionName } })

/** The gestures of the last drag surface: the real responder needs the touch history of a device. */
function gestures() {
  let config: PanResponderCallbacks = {}
  jest.spyOn(PanResponder, 'create').mockImplementation((given) => {
    config = given
    return { panHandlers: {} } as ReturnType<typeof PanResponder.create>
  })
  const event = (locationX: number) => ({ nativeEvent: { locationX } }) as never
  const move = (dx: number, dy = 0) => ({ dx, dy }) as never
  return {
    tap: (x: number) => act(async () => (config.onPanResponderGrant!(event(x), move(0)), config.onPanResponderRelease!(event(x), move(0)))),
    grant: (x: number) => act(async () => config.onPanResponderGrant!(event(x), move(0))),
    move: (dx: number, dy = 0) => act(async () => config.onPanResponderMove!(event(0), move(dx, dy))),
    release: (dx: number, dy = 0) => act(async () => config.onPanResponderRelease!(event(0), move(dx, dy))),
  }
}

afterEach(() => jest.restoreAllMocks())

describe('IPagination', () => {
  it('goes to pages, jumps and stops at the ends', async () => {
    const change = jest.fn()
    await show(<IPagination total={200} onChange={change} />)
    expect(screen.getByRole('button', { name: 'Previous Page' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Next Page' }))
    expect(change).toHaveBeenLastCalledWith(2, 10)
    expect(screen.getByRole('button', { name: '2' })).toBeSelected()
    await fireEvent.press(screen.getByRole('button', { name: /Next [35] Pages/ }))
    expect(change.mock.calls.at(-1)![0]).toBeGreaterThan(4)
  })

  it('shows page and pages where the numbers do not fit', async () => {
    await show(<IPagination total={200} current={6} testID="pages" />)
    await fireEvent(screen.getByTestId('pages'), 'layout', layout(200))
    expect(screen.getByText('6 / 20')).toBeTruthy()
  })

  it('takes a typed page, and the last one for a page past the end', async () => {
    const change = jest.fn()
    await show(<IPagination total={90} simple onChange={change} />)
    await fireEvent.changeText(screen.getByDisplayValue('1'), '40')
    await fireEvent(screen.getByDisplayValue('40'), 'submitEditing')
    expect(change).toHaveBeenLastCalledWith(9, 10)
    expect(screen.getByDisplayValue('9')).toBeTruthy()
  })

  it('changes the page size from a sheet and keeps the page inside', async () => {
    const change = jest.fn()
    await show(<IPagination total={100} defaultCurrent={8} onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Page size, 10 / page' }))
    await fireEvent.press(screen.getByRole('button', { name: '50 / page' }))
    expect(change).toHaveBeenLastCalledWith(2, 50)
  })

  it('keeps the first item on screen with `keepOnResize="item"`', async () => {
    const change = jest.fn()
    await show(<IPagination total={95} defaultCurrent={5} keepOnResize="item" onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Page size, 10 / page' }))
    await fireEvent.press(screen.getByRole('button', { name: '20 / page' }))
    expect(change).toHaveBeenLastCalledWith(3, 20)
  })
})

describe('ICheckbox and ICheckboxGroup', () => {
  it('toggles, and is read as mixed', async () => {
    const change = jest.fn()
    await show(
      <>
        <ICheckbox onChange={change}>Receipt</ICheckbox>
        <ICheckbox indeterminate>Some</ICheckbox>
      </>,
    )
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Receipt' }))
    expect(change).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole('checkbox', { name: 'Receipt' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Some' })).toBePartiallyChecked()
  })

  it('stops at the limit and keeps the order of choosing', async () => {
    const change = jest.fn()
    await show(<ICheckboxGroup options={options} max={2} onChange={change} />)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Three' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'One' }))
    expect(change).toHaveBeenLastCalledWith(['c', 'a'])
    expect(screen.getByRole('checkbox', { name: 'Two' })).toBeDisabled()
    expect(screen.getByText('You can choose up to 2')).toBeTruthy()
  })
})

describe('IRadio and IRadioGroup', () => {
  it.each(['default', 'button', 'card'] as const)('holds one value with the %s look', async (look) => {
    const change = jest.fn()
    await show(<IRadioGroup look={look} options={options} defaultValue="a" onChange={change} />)
    await fireEvent.press(screen.getByRole('radio', { name: /Two/ }))
    expect(change).toHaveBeenLastCalledWith('b')
    expect(screen.getByRole('radio', { name: /Two/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /One/ })).not.toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: /Four/ }))
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('is chosen alone and not pressed off', async () => {
    const change = jest.fn()
    await show(<IRadio onChange={change}>Alone</IRadio>)
    await fireEvent.press(screen.getByRole('radio'))
    await fireEvent.press(screen.getByRole('radio'))
    expect(change).toHaveBeenCalledTimes(1)
  })
})

describe('IChipGroup', () => {
  it('gives one value, or several in the order of the options', async () => {
    const one = jest.fn()
    const many = jest.fn()
    await show(
      <>
        <IChipGroup label="One" options={options} onChange={one} />
        <IChipGroup label="Many" multiple options={options} defaultValue={['c']} onChange={many} />
      </>,
    )
    await fireEvent.press(screen.getByRole('radio', { name: 'Two' }))
    expect(one).toHaveBeenLastCalledWith('b')
    await fireEvent.press(screen.getByRole('checkbox', { name: 'One' }))
    expect(many).toHaveBeenLastCalledWith(['a', 'c'])
  })

  it('keeps a value whose option is not there yet when multiple', async () => {
    const many = jest.fn()
    await show(<IChipGroup label="Many" multiple options={options} defaultValue={['later', 'c']} onChange={many} />)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'One' }))
    expect(many).toHaveBeenLastCalledWith(['later', 'a', 'c'])
  })
})

describe('ICollapse', () => {
  it('opens one panel at a time and keeps what was built', async () => {
    const change = jest.fn()
    await show(<ICollapse accordion onChange={change} items={[{ key: 'a', header: 'First', content: 'Inside one' }, { key: 'b', header: 'Second', content: 'Inside two' }]} />)
    expect(screen.queryByText('Inside one', { includeHiddenElements: true })).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'First' }))
    expect(screen.getByRole('button', { name: 'First' })).toBeExpanded()
    await fireEvent.press(screen.getByRole('button', { name: 'Second' }))
    expect(change).toHaveBeenLastCalledWith(['b'])
    expect(screen.queryByText('Inside one')).toBeNull()
    expect(screen.getByText('Inside one', { includeHiddenElements: true })).toBeTruthy()
  })
})

describe('IRate', () => {
  it('is tapped, cleared, dragged and stepped by a screen reader', async () => {
    const gesture = gestures()
    const change = jest.fn()
    await show(<IRate label="Score" allowHalf onChange={change} />)
    await gesture.tap(130)
    expect(change).toHaveBeenLastCalledWith(3)
    await gesture.tap(130)
    expect(change).toHaveBeenLastCalledWith(0)
    await gesture.grant(10)
    await gesture.move(100)
    expect(change).toHaveBeenCalledTimes(2)
    await gesture.release(100)
    expect(change).toHaveBeenLastCalledWith(2.5)
    const rate = screen.getByLabelText('Score')
    await fireEvent(rate, 'accessibilityAction', action('increment'))
    expect(change).toHaveBeenLastCalledWith(3)
    expect(rate).toHaveAccessibilityValue({ text: '3 of 5 stars' })
  })

  it('is an image when it shows a score only', async () => {
    await show(<IRate value={4.5} disabled />)
    expect(screen.getByRole('image', { name: '4.5 of 5 stars' })).toBeTruthy()
  })
})

describe('ISlider', () => {
  it('follows a tap and a sideways drag, not a vertical one', async () => {
    const gesture = gestures()
    const change = jest.fn()
    const end = jest.fn()
    await show(<ISlider label="Discount" step={5} onChange={change} onChangeEnd={end} testID="slider" />)
    await fireEvent(screen.getByTestId('slider'), 'layout', layout(224))
    await gesture.tap(112)
    expect(change).toHaveBeenLastCalledWith(50)
    expect(end).toHaveBeenLastCalledWith(50)
    await gesture.grant(112)
    await gesture.move(8, 40)
    await gesture.release(8, 40)
    expect(change).toHaveBeenCalledTimes(1)
    await gesture.grant(112)
    await gesture.move(50)
    expect(change).toHaveBeenLastCalledWith(75)
    await gesture.release(50)
    expect(end).toHaveBeenCalledTimes(2)
  })

  it('is stepped by a screen reader', async () => {
    const change = jest.fn()
    await show(<ISlider label="Discount" defaultValue={10} step={5} onChange={change} />)
    await fireEvent(screen.getByLabelText('Discount'), 'accessibilityAction', action('decrement'))
    expect(change).toHaveBeenLastCalledWith(5)
    expect(screen.getByLabelText('Discount')).toHaveAccessibilityValue({ now: 5, text: '5' })
  })

  it('says and shows the value the way the app writes it', async () => {
    const gesture = gestures()
    await show(<ISlider label="Radius" defaultValue={1} max={2} format={(value) => `${[5, 10, 20][value]} km`} testID="slider" />)
    expect(screen.getByTestId('slider')).toHaveAccessibilityValue({ now: 1, text: '10 km' })
    await fireEvent(screen.getByTestId('slider'), 'layout', layout(224))
    await gesture.grant(112)
    await gesture.move(100)
    expect(screen.getByText('20 km', { includeHiddenElements: true })).toBeTruthy()
  })
})

describe('ISegmented', () => {
  it('chooses and puts its thumb under the chosen option', async () => {
    const change = jest.fn()
    await show(<ISegmented options={options} defaultValue="a" onChange={change} />)
    expect(screen.queryByTestId('ispa-thumb')).toBeNull()
    await fireEvent(screen.getByText('Three'), 'layout', layout(40))
    await fireEvent.press(screen.getByRole('radio', { name: 'Two' }))
    expect(change).toHaveBeenLastCalledWith('b')
    expect(screen.getByRole('radio', { name: 'Two' })).toBeChecked()
    expect(screen.getByTestId('ispa-thumb')).toBeTruthy()
  })

  it('stays readable on a dark theme whose edges are light', async () => {
    await show(<ISegmented options={options} defaultValue="a" />, { colorScheme: 'dark', theme: { dark: { borderStrong: '#9aaf9f' } } })
    await fireEvent(screen.getByText('Three'), 'layout', layout(40))
    const { backgroundColor } = StyleSheet.flatten(screen.getByTestId('ispa-thumb').props.style)
    expect(contrastRatio(createTheme(true).colors.ink, backgroundColor)).toBeGreaterThan(4.5)
  })
})

describe('ISwitch', () => {
  it('toggles with its title and state as name, and waits while loading', async () => {
    const change = jest.fn()
    const view = await show(<ISwitch title="Alerts" textOn="On" textOff="Off" onChange={change} />)
    await fireEvent.press(screen.getByRole('switch', { name: 'Alerts, Off' }))
    expect(change.mock.calls[0]![0]).toBe(true)
    expect(screen.getByRole('switch', { name: 'Alerts, On' })).toBeChecked()
    await view.rerender(<ISwitch title="Alerts" loading onChange={change} />)
    await fireEvent.press(screen.getByRole('switch'))
    expect(change).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('switch')).toHaveAccessibilityValue({ text: 'Loading' })
  })

  it('takes its name from the form item', async () => {
    await show(
      <IFormItem label="Open">
        <ISwitch />
      </IFormItem>,
    )
    expect(screen.getByRole('switch', { name: 'Open' })).toBeTruthy()
  })
})

describe('IToggleButton', () => {
  it('flips, follows the app and ignores presses while loading', async () => {
    const change = jest.fn()
    const view = await show(<IToggleButton label="Like" count={2} onChange={change} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Like' }))
    expect(change).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole('button')).toBeSelected()
    await view.rerender(<IToggleButton label="Like" loading onChange={change} />)
    await fireEvent.press(screen.getByRole('button'))
    expect(change).toHaveBeenCalledTimes(1)
  })
})

const tabs = [
  { key: 'a', label: 'Details', children: 'Panel A' },
  { key: 'b', label: 'Stock', children: 'Panel B' },
  { key: 'c', label: 'History', disabled: true },
]

describe('ITabs', () => {
  it('shows one panel and keeps the others that were shown', async () => {
    const change = jest.fn()
    await show(<ITabs items={tabs} onChange={change} />)
    expect(screen.queryByText('Panel B', { includeHiddenElements: true })).toBeNull()
    await fireEvent.press(screen.getByRole('tab', { name: 'Stock' }))
    expect(change).toHaveBeenLastCalledWith('b')
    expect(screen.getByRole('tab', { name: 'Stock' })).toBeSelected()
    expect(screen.queryByText('Panel A')).toBeNull()
    expect(screen.getByText('Panel A', { includeHiddenElements: true })).toBeTruthy()
    await fireEvent.press(screen.getByRole('tab', { name: 'History' }))
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('plays by itself, past a disabled tab, until a tab is pressed', async () => {
    jest.useFakeTimers()
    const change = jest.fn()
    await show(<ITabs items={tabs} autoplay interval={1000} onChange={change} />)
    await act(async () => jest.advanceTimersByTime(1100))
    expect(change).toHaveBeenLastCalledWith('b')
    await act(async () => jest.advanceTimersByTime(1100))
    expect(change).toHaveBeenLastCalledWith('a')
    await fireEvent.press(screen.getByRole('tab', { name: 'Details' }))
    await act(async () => jest.advanceTimersByTime(3000))
    expect(change).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
    jest.useRealTimers()
  })
})

describe('the choices', () => {
  it('are readable', async () => {
    await expectAccessible(
      <>
        <IPagination total={385} showTotal={(total) => `${total} orders`} />
        <IPagination total={90} simple />
        <IPagination total={90} disabled />
        <ICheckbox defaultValue>Receipt</ICheckbox>
        <ICheckbox label="Bare" />
        <ICheckbox disabled>Terms</ICheckbox>
        <ICheckboxGroup label="Days" options={options} max={1} defaultValue={['a']} />
        <ICheckboxGroup look="chip" options={options} defaultValue={['a']} />
        <IRadioGroup options={options} defaultValue="a" />
        <IRadioGroup look="button" options={options} defaultValue="a" />
        <IRadioGroup look="button" buttonStyle="solid" options={options} defaultValue="d" />
        <IRadioGroup look="card" options={[{ value: 'a', label: 'Express', description: 'Next day', extra: '$4' }]} />
        <IChipGroup label="Category" options={[...options, { value: 'e', label: 'All', count: 4 }]} defaultValue="e" />
        <ICollapse defaultValue={['a']} items={[{ key: 'a', header: 'Returns', extra: '30 days', content: 'Bring the receipt' }]} />
        <IRate label="Score" defaultValue={2} />
        <IRate value={4} disabled />
        <ISlider label="Discount" />
        <ISlider label="Fixed" disabled />
        <ISegmented label="Range" options={options} defaultValue="a" />
        <ISwitch title="Alerts" desc="When stock is low" textOn="On" />
        <ISwitch label="Saving" loading />
        <IToggleButton label="Like" count={3} defaultPressed />
        <IToggleButton label="Save" icon="bookmark" defaultPressed />
        <IToggleButton label="Archived" disabled />
        <ITabs items={tabs} />
        <ITabs type="card" autoplay items={tabs} />
      </>,
    )
  })
})
