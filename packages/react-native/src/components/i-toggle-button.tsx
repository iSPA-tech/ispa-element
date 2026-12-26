import { memo, type Ref } from 'react'
import { Text, useWindowDimensions, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { SIZES, type IspaSize } from '../foundation/size'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IToggleButtonProps {
  ref?: Ref<ViewRef>
  /** On or off. A press flips it; a new value from the app takes over. */
  pressed?: boolean
  defaultPressed?: boolean
  onChange?: (pressed: boolean) => void
  /** The name of the button. It never changes with the state. */
  label?: string
  icon?: 'heart' | 'bookmark' | 'star'
  /** A number shown after the label; `null` shows none. The app owns it. */
  count?: number | null
  /** A save is in flight: presses are ignored and the button is busy. */
  loading?: boolean
  size?: IspaSize
  disabled?: boolean
  onPress?: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

const PATHS = {
  heart: 'M10 17S3.75 13.2 2.3 9.25C1.35 6.6 3.1 3.75 5.85 3.75c1.65 0 3 .9 4.15 2.5 1.15-1.6 2.5-2.5 4.15-2.5 2.75 0 4.5 2.85 3.5 5.5C16.25 13.2 10 17 10 17z',
  bookmark: 'M5.25 3h9.5a.75.75 0 0 1 .75.75V17.5L10 13.75 4.5 17.5V3.75A.75.75 0 0 1 5.25 3z',
  star: 'M10 2.75l2.25 4.6 5 .75-3.6 3.5.85 5-4.5-2.4-4.5 2.4.85-5-3.6-3.5 5-.75z',
}

/**
 * A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed and an optional count.
 *
 * Contract: packages/contracts/components/toggle-button.md
 */
export const IToggleButton = memo(function IToggleButton({
  ref, pressed, defaultPressed = false, onChange, label = '', icon = 'heart', count = null, loading = false, size = 'sm', disabled = false, onPress, style, testID,
}: IToggleButtonProps) {
  const { theme, t } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const c = theme.colors
  const [on, setOn] = useValue(pressed, defaultPressed, onChange)
  const { height, padding, gap, fontSize, icon: iconSize } = SIZES[size]
  const ink = disabled ? c.inkFaint : on ? (icon === 'heart' ? c.dangerInk : c.primaryInk) : c.ink
  const spoken = [count, loading ? t('ispa.spin.loading', 'Loading') : null].filter((part) => part !== null).join(', ')
  const text = textStyle(theme, fontSize, { color: ink, height: 1.25 })
  return (
    <Touch
      ref={ref}
      testID={testID}
      onPress={(event) => {
        onPress?.(event)
        if (!loading) setOn(!on)
      }}
      disabled={disabled}
      style={[{ maxWidth: '100%' }, style]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on, disabled: disabled || loading || undefined, busy: loading || undefined }}
      accessibilityValue={spoken ? { text: spoken } : undefined}
    >
      {({ active, focused }) => (
        <View
          style={{
            opacity: disabled ? 0.4 : loading ? 0.7 : 1,
            minHeight: height,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap,
            paddingHorizontal: padding - 1,
            paddingVertical: 3,
            borderRadius: theme.radius,
            borderWidth: 1,
            borderColor: c.borderStrong,
            backgroundColor: active && !loading ? c.surfaceSunken : c.surface,
          }}
        >
          {/* Pressed, the outline is filled: the same path drawn twice. */}
          <View style={{ width: iconSize + 2, height: iconSize + 2, flexShrink: 0 }}>
            {on && (
              <View style={{ position: 'absolute' }}>
                <IIcon icon={{ path: PATHS[icon] }} size={iconSize + 2} color={ink} />
              </View>
            )}
            <IIcon icon={{ path: PATHS[icon], stroke: 1.5 }} size={iconSize + 2} color={ink} />
          </View>
          <Text style={[text, { flexShrink: 1 }]}>{label}</Text>
          {count !== null && <Text style={[text, { minWidth: fontSize * fontScale * 1.8, fontVariant: ['tabular-nums'] }]}>{count}</Text>}
          <FocusRing visible={focused} radius={theme.radius} />
        </View>
      )}
    </Touch>
  )
})
