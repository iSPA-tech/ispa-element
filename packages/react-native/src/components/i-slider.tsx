import { ratioOf, sliderKey, valueAtRatio } from '@ispa-tech/element-core/slider'
import { memo, useRef, useState, type Ref } from 'react'
import { I18nManager, Text, View, type AccessibilityActionEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useField, useValue } from '../foundation/field'
import { useSideDrag } from '../foundation/side-drag'
import type { IspaStatus } from '../foundation/size'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface ISliderProps {
  ref?: Ref<ViewRef>
  value?: number
  defaultValue?: number
  /** Each new value, also while the finger drags. */
  onChange?: (value: number) => void
  /** Once, when the finger lifts, and after each step of a screen reader. */
  onChangeEnd?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  label?: string
  /** How the value is written in the bubble and read by a screen reader, such as `(v) => `${v} km``. Left out, the number is written. */
  format?: (value: number) => string
  status?: IspaStatus
  style?: StyleProp<ViewStyle>
  testID?: string
}

const HANDLE = 24

/**
 * A handle on a rail that chooses a number between a minimum and a maximum, by tap or sideways drag. A screen reader changes it with its
 * increment and decrement actions.
 *
 * Contract: packages/contracts/components/slider.md
 */
export const ISlider = memo(function ISlider({ ref, value, defaultValue = 0, onChange, onChangeEnd, min = 0, max = 100, step = 1, disabled = false, label, format, status, style, testID }: ISliderProps) {
  const { theme, locale } = useIspaConfig()
  const c = theme.colors
  const field = useField({ label, status })
  const [own, setOwn] = useValue(value, defaultValue, onChange)
  const [width, setWidth] = useState(0)
  const [dragging, setDragging] = useState(false)
  // What was last given to the app during this drag.
  const given = useRef<number | null>(null)
  // A value outside the range shows at the nearest end.
  const shown = Math.min(max, Math.max(min, own))
  const percent = `${ratioOf(shown, min, max) * 100}%` as const
  const text = format?.(shown) ?? new Intl.NumberFormat(locale, { maximumFractionDigits: 10 }).format(shown)

  const moveTo = (x: number) => {
    let ratio = (x - HANDLE / 2) / (width - HANDLE)
    if (I18nManager.isRTL) ratio = 1 - ratio
    const next = valueAtRatio(ratio, min, max, step)
    if (next !== (given.current ?? own)) setOwn(next)
    given.current = next
  }
  const finish = () => {
    onChangeEnd?.(given.current ?? shown)
    given.current = null
    setDragging(false)
  }
  const drag = useSideDrag({
    onTap: (x) => {
      moveTo(x)
      finish()
    },
    onDrag: (x) => {
      setDragging(true)
      moveTo(x)
    },
    onDragEnd: finish,
  })
  const act = (event: AccessibilityActionEvent) => {
    const name = event.nativeEvent.actionName
    if (name !== 'increment' && name !== 'decrement') return
    const next = sliderKey(name === 'increment' ? 'ArrowRight' : 'ArrowLeft', shown, min, max, step)!
    if (next !== own) setOwn(next)
    onChangeEnd?.(next)
  }

  const fill = disabled ? c.borderStrong : c.primary
  const rail = { position: 'absolute', top: theme.tapTarget / 2 - 3, height: 6, borderRadius: 3 } as const
  return (
    <View
      ref={ref}
      testID={testID}
      {...(disabled ? undefined : drag)}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={field.label}
      accessibilityHint={field.message}
      accessibilityState={{ disabled: disabled || undefined }}
      // Android takes whole numbers here; the text says the value as it is.
      accessibilityValue={{ min: Math.round(min), max: Math.round(max), now: Math.round(shown), text }}
      accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={disabled ? undefined : act}
      style={[{ alignSelf: 'stretch', minHeight: theme.tapTarget }, style]}
    >
      <View style={{ position: 'absolute', top: 0, bottom: 0, start: HANDLE / 2, end: HANDLE / 2, pointerEvents: 'none' }}>
        <View style={[rail, { start: 0, end: 0, backgroundColor: c.border }]} />
        <View style={[rail, { start: 0, width: percent, backgroundColor: fill }]} />
        <View
          style={{
            position: 'absolute',
            top: (theme.tapTarget - HANDLE) / 2,
            start: percent,
            marginStart: -HANDLE / 2,
            width: HANDLE,
            height: HANDLE,
            borderRadius: HANDLE / 2,
            borderWidth: 3,
            borderColor: fill,
            backgroundColor: c.surface,
          }}
        />
        {dragging && (
          // The bubble with the value, over the handle.
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', bottom: theme.tapTarget - 4, start: percent, marginStart: -60, width: 120, alignItems: 'center' }}
          >
            <View style={{ backgroundColor: c.ink, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={textStyle(theme, 13, { color: c.surface, tabular: true })}>{text}</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  )
})
