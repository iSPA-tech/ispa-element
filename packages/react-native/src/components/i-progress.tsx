import { memo, useState, type Ref } from 'react'
import { Animated, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useIspaConfig } from '../config'
import { useAnimatedTo } from '../foundation/motion'
import type { IspaSize } from '../foundation/size'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IProgressProps {
  ref?: Ref<ViewRef>
  /** 0 to 100; anything outside is cut off. */
  percent?: number
  type?: 'line' | 'circle'
  status?: 'normal' | 'active' | 'success' | 'exception'
  /** Show the percentage. */
  showInfo?: boolean
  /** `small` (`xs`, `sm`) is the small line and circle. */
  size?: IspaSize | 'small' | 'default'
  /** `primary`, `success`, `warning`, `danger` or `info`; anything else is ignored. */
  strokeColor?: string
  /** What a screen reader calls it. */
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

// The circle is drawn on a 100 by 100 view box: radius 46 leaves room for the 8 wide stroke.
const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const Arc = Animated.createAnimatedComponent(Circle)

/**
 * How far a task has come, as a line or a ring, with the percentage beside it.
 *
 * Contract: packages/contracts/components/progress.md
 */
export const IProgress = memo(function IProgress({ ref, percent = 0, type = 'line', status = 'normal', showInfo = true, size = 'default', strokeColor, label, style, testID }: IProgressProps) {
  const { theme, t } = useIspaConfig()
  const c = theme.colors
  const value = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  // The primary fill is too dark to see on the dark track.
  const colors = { primary: theme.dark ? c.primaryInk : c.primary, success: c.success, warning: c.warning, danger: c.danger, info: c.info }
  const tone =
    strokeColor && Object.hasOwn(colors, strokeColor)
      ? (strokeColor as keyof typeof colors)
      : status === 'exception'
        ? 'danger'
        : status === 'success' || value >= 100
          ? 'success'
          : 'primary'
  const color = colors[tone]
  const small = size === 'xs' || size === 'sm' || size === 'small'
  const part = useAnimatedTo(value, { duration: 'slow', curve: 'smoothCurve', native: false })
  const text = `${Math.round(value)}%`
  const diameter = small ? 80 : 120
  const [ring] = useState(() => ({ inputRange: [0, 100], outputRange: [CIRCUMFERENCE, 0] }))

  return (
    <View
      ref={ref}
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('ispa.progress.label', 'Progress')}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value), text }}
      style={[type === 'circle' ? { width: diameter, height: diameter } : { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}
    >
      {type === 'circle' ? (
        <>
          <Svg width={diameter} height={diameter} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r={RADIUS} stroke={c.border} strokeWidth="8" fill="none" />
            {value > 0 && (
              <Arc
                cx="50"
                cy="50"
                r={RADIUS}
                stroke={color}
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${CIRCUMFERENCE}`}
                strokeDashoffset={part.interpolate(ring)}
                transform="rotate(-90 50 50)"
              />
            )}
          </Svg>
          {showInfo && (
            <View style={{ position: 'absolute', top: 14, bottom: 14, start: 14, end: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.5} style={textStyle(theme, small ? 15 : 22, { weight: '500', tabular: true })}>
                {text}
              </Text>
            </View>
          )}
        </>
      ) : (
        <>
          <View style={{ flex: 1, height: small ? 6 : 8, borderRadius: 999, overflow: 'hidden', backgroundColor: c.border }}>
            <Animated.View style={{ width: part.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: '100%', borderRadius: 999, backgroundColor: color }} />
          </View>
          {showInfo && <Text style={[textStyle(theme, 15, { color: 'inkMuted', tabular: true }), { minWidth: 40, textAlign: 'right' }]}>{text}</Text>}
        </>
      )}
    </View>
  )
})
