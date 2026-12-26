import { odometerDigits } from '@ispa-tech/element-core/count'
import { memo, useState } from 'react'
import { Animated, I18nManager, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useCountUp } from '../foundation/figures'
import { useAnimatedTo, type MotionName } from '../foundation/motion'
import { textStyle } from '../theme/theme'

export interface ICountProps {
  /** `null`, or anything that is not a finite number, shows `placeholder`. */
  value?: number | null
  /** `countup` runs through the numbers in between, `odometer` slides each digit to its new one. */
  mode?: 'countup' | 'odometer'
  format?: Intl.NumberFormatOptions
  placeholder?: string
  /** The name of a duration of the theme. */
  duration?: MotionName
  /** BCP 47 locale for the number; left out, that of the provider. */
  locale?: string
  /** The style of the text of the number. */
  style?: StyleProp<TextStyle>
  testID?: string
}

/**
 * A formatted number that moves to a new value. A screen reader only ever gets the final value.
 *
 * Contract: packages/contracts/components/count.md
 */
export const ICount = memo(function ICount({ value = null, mode = 'countup', format, placeholder = '—', duration = 'base', locale, style, testID }: ICountProps) {
  const config = useIspaConfig()
  const { theme, reducedMotion } = config
  const formatter = new Intl.NumberFormat(locale ?? config.locale, format)
  const amount = Number.isFinite(value) ? value : null
  const finalText = amount === null ? placeholder : formatter.format(amount)
  const odometer = mode === 'odometer' && amount !== null
  const shown = useCountUp(amount, mode === 'odometer' || reducedMotion ? 0 : theme.motion[duration], formatter.resolvedOptions().maximumFractionDigits)
  const given = StyleSheet.flatten(style) ?? {}
  const look: TextStyle = {
    ...textStyle(theme, 16, { tabular: true }),
    // A size of the app without a line height of its own gets one that fits.
    ...(given.fontSize && { lineHeight: Math.round(given.fontSize * 1.3) }),
    ...given,
  }

  if (!odometer) {
    return (
      <Text testID={testID} accessibilityLabel={finalText} style={look}>
        {shown === null ? placeholder : formatter.format(shown)}
      </Text>
    )
  }
  const columns = odometerDigits(finalText)
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={finalText}>
      {/* A number runs from left to right in every language. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row' }}>
        {columns.map((column, index) =>
          // Keyed from the right, so the units column stays the units column when the number grows.
          column.digit === null ? (
            <Text key={columns.length - index} style={look}>
              {column.char}
            </Text>
          ) : (
            <Digit key={columns.length - index} digit={column.digit} duration={duration} style={look} />
          ),
        )}
      </View>
    </View>
  )
})

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function Digit({ digit, duration, style }: { digit: number; duration: MotionName; style: TextStyle }) {
  const at = useAnimatedTo(digit, { duration, curve: 'smoothCurve' })
  const [height, setHeight] = useState(0)
  return (
    <View style={{ overflow: 'hidden' }}>
      {/* Gives the column its size. */}
      <Text onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={[style, { opacity: 0 }]}>
        0
      </Text>
      {height > 0 && (
        <Animated.View style={{ position: 'absolute', top: 0, start: 0, end: 0, transform: [{ translateY: Animated.multiply(at, -height) }] }}>
          {DIGITS.map((n) => (
            <Text key={n} style={[style, { height, textAlign: 'center' }]}>
              {n}
            </Text>
          ))}
        </Animated.View>
      )}
    </View>
  )
}
