import { parseNumberText, plainNumber, settledNumber, stepNumber, toNumberValue, typedNumber } from '@ispa-tech/element-core/input-number'
import { memo, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { caretColors, FieldBox, useField } from '../foundation/field'
import { IconContext, IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { Content } from '../foundation/text'
import { Touch } from '../foundation/touch'
import { holdField } from '../foundation/unsettled'
import { textStyle } from '../theme/theme'
import type { InputRef } from './i-input'

/** The props of a `TextInput` go to it; `style` goes to the root. */
export interface IInputNumberProps extends Omit<TextInputProps, 'ref' | 'onChange' | 'onChangeText' | 'value' | 'defaultValue' | 'style' | 'readOnly' | 'editable' | 'multiline'> {
  ref?: Ref<InputRef>
  /** Null is an empty field. */
  value?: number | null
  defaultValue?: number | null
  /** Every text that is a number in range is reported at once; the rest is settled when the field is left, or when a control of the package is pressed. */
  onChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number | string
  /** Number of decimals kept. Without it, the decimals of `step` bound a stepped value and typed text is kept as typed. */
  precision?: number | null
  /** Text shown for a value while the field does not have the focus, for example with a unit or grouping. */
  formatter?: (value: string, info: { userTyping: boolean; input: string }) => string
  /** Turns the shown text back into a number-like string. Needed with a `formatter` that adds characters. */
  parser?: (text: string) => number | string
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  size?: IspaSize
  status?: IspaStatus
  disabled?: boolean
  readOnly?: boolean
  /** The minus and plus buttons. Holding one repeats the step. */
  controls?: boolean
  /** Attached outside the field. */
  addonBefore?: ReactNode
  addonAfter?: ReactNode
  /** The return key of the keyboard; the value is settled. */
  onPressEnter?: (value: number | null) => void
  onStep?: (value: number, info: { offset: number; type: 'up' | 'down' }) => void
  /** As wide as the buttons and a short number; a `width` here changes it. */
  style?: StyleProp<ViewStyle>
}

// The decimal keyboard of many languages, Vietnamese among them, has a comma and no dot.
const comma = (text: string) => text.replace(/^(\s*-?\d*),(\d*\s*)$/, '$1.$2')

/**
 * Number field with limits, a step, fixed decimals, and a formatter for units or grouping. A minus and a plus button stand at its ends.
 *
 * Contract: packages/contracts/components/input-number.md
 */
export const IInputNumber = memo(function IInputNumber({
  ref, value, defaultValue = null, onChange, min = -Infinity, max = Infinity, step = 1, precision = null, formatter, parser, label, size = 'base', status,
  disabled = false, readOnly = false, controls = true, addonBefore, addonAfter, onPressEnter, onStep, onFocus, onBlur, onSubmitEditing, style, ...rest
}: IInputNumberProps) {
  const { theme, t } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const item = useField({ label, status })
  const limits = { min, max, precision }
  const read = parser ?? comma
  const plain = (n: number | null) => (n === null ? '' : plainNumber(n, precision))
  const display = (n: number | null) => (n === null || !formatter ? plain(n) : formatter(plain(n), { userTyping: false, input: plain(n) }))
  const editing = (n: number | null) => (formatter && parser ? display(n) : plain(n))

  // `draft` is the text while the person has the field; without it the value shows.
  const given = value === undefined ? defaultValue : value
  const [field, setField] = useState(() => ({ seen: given, current: toNumberValue(given), focused: false, draft: null as string | null }))
  if (value !== undefined && !Object.is(field.seen, value)) {
    const next = toNumberValue(value)
    let { draft } = field
    // A new value from the app replaces the typed text, unless the text already says it.
    if (next !== field.current) draft = !field.focused ? null : parseNumberText(draft ?? '', read) === next ? draft : editing(next)
    setField({ ...field, seen: value, current: next, draft })
  }
  const { current, focused } = field
  const text = field.draft ?? display(current)
  const editable = !disabled && !readOnly

  function update(next: number | null, patch: Partial<typeof field>) {
    setField((now) => ({ ...now, ...patch, current: next }))
    if (next !== current) onChange?.(next)
  }
  /** Leaving the field, or the return key: clamp and round. An unreadable text goes back. */
  function settle(stays: boolean, draft = stays && !formatter) {
    const next = settledNumber(text, current, limits, read)
    update(next, { focused: stays, draft: draft ? editing(next) : null })
    setSettled((n) => n + 1)
    return next
  }
  const [settled, setSettled] = useState(0)
  // The presses that settled the text. They go on when the app has rendered with the number.
  const presses = useRef<Array<() => void>>([])
  const goOn = () => presses.current.splice(0).forEach((press) => queueMicrotask(press))
  useEffect(() => {
    goOn()
    if (!settled || value === undefined) return
    // An app may keep its value or give another one: after a settled text the field shows what the app says.
    const kept = toNumberValue(value)
    setField((now) => (now.current === kept ? now : { ...now, current: kept, draft: now.focused ? editing(kept) : null }))
    // Only after a text was settled (not for a new `value`, which is taken above).
  }, [settled])
  const ask = useRef<(press: () => void) => boolean>(() => false)
  useEffect(() => {
    ask.current = (press) => {
      if (!presses.current.length && (!editable || settle(true, true) === current)) return false
      presses.current.push(press)
      return true
    }
  })
  useEffect(() => (focused ? holdField((press) => ask.current(press)) : undefined), [focused])
  useEffect(() => goOn, [])
  const atLimit = (direction: 1 | -1) => current !== null && (direction === 1 ? current >= max : current <= min)

  const repeat = useRef<ReturnType<typeof setInterval>>(undefined)
  const stop = () => clearInterval(repeat.current)
  function stepBy(direction: 1 | -1) {
    if (!editable || atLimit(direction)) return stop()
    const { value: next, offset } = stepNumber(current, direction, step, 1, limits)
    update(next, { draft: focused ? editing(next) : null })
    onStep?.(next, { offset, type: direction === 1 ? 'up' : 'down' })
  }
  // A held button steps from the value of the latest render.
  const latest = useRef(stepBy)
  useEffect(() => void (latest.current = stepBy))
  useEffect(() => stop, [])

  const { height, padding, fontSize, icon: iconSize } = SIZES[size]
  const slop = Math.max(0, (theme.tapTarget - height) / 2)
  const line = theme.colors.border
  const button = (direction: 1 | -1) => {
    const off = !editable || atLimit(direction)
    return (
      <Touch
        target={{ width: theme.tapTarget, height }}
        hitSlop={{ top: slop, bottom: slop }}
        disabled={off}
        onPress={() => stepBy(direction)}
        onLongPress={() => {
          stop()
          latest.current(direction)
          repeat.current = setInterval(() => latest.current(direction), 100)
        }}
        onPressOut={stop}
        accessibilityRole="button"
        accessibilityLabel={direction === 1 ? t('ispa.input-number.increase', 'Increase') : t('ispa.input-number.decrease', 'Decrease')}
        accessibilityState={{ disabled: off || undefined }}
        style={{ alignSelf: 'stretch' }}
      >
        {({ active }) => (
          <View
            style={{
              flexGrow: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: line,
              backgroundColor: active ? theme.colors.surfaceSunken : 'transparent',
              ...(direction === 1
                ? { borderStartWidth: 1, borderTopEndRadius: addonAfter ? 0 : theme.radius, borderBottomEndRadius: addonAfter ? 0 : theme.radius }
                : { borderEndWidth: 1, borderTopStartRadius: addonBefore ? 0 : theme.radius, borderBottomStartRadius: addonBefore ? 0 : theme.radius }),
            }}
          >
            <IIcon icon={direction === 1 ? icons.plus : icons.minus} size={iconSize} color={off ? theme.colors.borderStrong : active ? theme.colors.primaryInk : theme.colors.inkMuted} />
          </View>
        )}
      </Touch>
    )
  }

  const addon = (child: ReactNode, start: boolean) => (
    <View
      style={{
        justifyContent: 'center',
        paddingHorizontal: padding,
        backgroundColor: theme.colors.surfaceSunken,
        borderWidth: 1,
        borderColor: theme.colors.borderStrong,
        ...(start
          ? { borderEndWidth: 0, borderTopStartRadius: theme.radius, borderBottomStartRadius: theme.radius }
          : { borderStartWidth: 0, borderTopEndRadius: theme.radius, borderBottomEndRadius: theme.radius }),
      }}
    >
      <IconContext.Provider value={{ size: iconSize, color: theme.colors.inkMuted }}>
        <Content style={textStyle(theme, fontSize, { color: 'inkMuted' })}>{child}</Content>
      </IconContext.Provider>
    </View>
  )

  // Wider with large text, so that the number keeps its room between the buttons. What stands beside the field comes on top.
  const short = (controls ? theme.tapTarget * 2 : 0) + fontScale * fontSize * 5.25
  return (
    <View style={[{ alignSelf: 'flex-start', maxWidth: '100%', minHeight: theme.tapTarget, justifyContent: 'center' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
        {addonBefore ? addon(addonBefore, true) : null}
        <FieldBox size={size} status={item.status} focused={focused} disabled={disabled} joinedStart={Boolean(addonBefore)} joinedEnd={Boolean(addonAfter)} style={{ width: short, flexGrow: 1, flexShrink: 1, paddingHorizontal: 0, alignItems: 'stretch' }}>
          {controls && button(-1)}
          <TextInput
            keyboardType={min < 0 ? 'numbers-and-punctuation' : precision === 0 ? 'number-pad' : 'decimal-pad'}
            returnKeyType="done"
            autoCorrect={false}
            {...rest}
            ref={ref}
            value={text}
            editable={editable}
            placeholderTextColor={theme.colors.inkFaint}
            {...caretColors(theme)}
            onChangeText={(typed) => {
              const next = typedNumber(typed, limits, read)
              update(next === undefined ? current : next, { draft: typed })
            }}
            onFocus={(event) => {
              // Without a parser the plain number is edited: a formatted text is awkward to type into.
              const draft = formatter && !parser ? plain(current) : text
              setField((now) => ({ ...now, focused: true, draft }))
              onFocus?.(event)
            }}
            onBlur={(event) => {
              settle(false)
              onBlur?.(event)
            }}
            onSubmitEditing={(event) => {
              onSubmitEditing?.(event)
              onPressEnter?.(settle(focused))
            }}
            accessibilityRole="adjustable"
            accessibilityLabel={item.label}
            accessibilityHint={item.message}
            accessibilityState={{ disabled: disabled || undefined }}
            accessibilityValue={{ text }}
            accessibilityActions={editable ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === 'increment') stepBy(1)
              if (nativeEvent.actionName === 'decrement') stepBy(-1)
            }}
            style={[
              textStyle(theme, fontSize, { color: disabled ? 'inkFaint' : 'ink', tabular: true }),
              { flex: 1, minWidth: 0, width: '100%', lineHeight: undefined, padding: 0, paddingHorizontal: controls ? 4 : padding, textAlign: controls ? 'center' : 'auto', outlineWidth: 0 },
            ]}
          />
          {controls && button(1)}
        </FieldBox>
        {addonAfter ? addon(addonAfter, false) : null}
      </View>
    </View>
  )
})
