import { memo, type ReactNode, type Ref } from 'react'
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { useIspaConfig } from '../config'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IDividerProps {
  ref?: Ref<ViewRef>
  type?: 'horizontal' | 'vertical'
  /** Where the text sits. From right to left, `left` is at the right. */
  orientation?: 'left' | 'center' | 'right'
  dashed?: boolean
  /** The text in a horizontal divider. */
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Line between sections, optionally with a short text in it, or a vertical line between items on one row.
 *
 * Contract: packages/contracts/components/divider.md
 */
export const IDivider = memo(function IDivider({ ref, type = 'horizontal', orientation = 'center', dashed, children, style, testID }: IDividerProps) {
  const { theme } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const color = theme.colors.border
  const upright = type === 'vertical'

  // A border of one side cannot be dashed on iOS, so a dashed line is drawn.
  const line = (length?: number) =>
    dashed ? (
      <Svg width={upright ? 1 : '100%'} height={upright ? length : 1}>
        <Line x1={upright ? 0.5 : 0} y1={upright ? 0 : 0.5} x2={upright ? 0.5 : '100%'} y2={upright ? '100%' : 0.5} stroke={color} strokeWidth={1} strokeDasharray="4 3" />
      </Svg>
    ) : (
      <View style={{ width: upright ? 1 : '100%', height: upright ? length : 1, backgroundColor: color }} />
    )

  if (upright)
    return (
      <View ref={ref} testID={testID} role="separator" style={[{ paddingHorizontal: 8 }, style]}>
        {line(14 * fontScale)}
      </View>
    )
  if (children === undefined || children === null || children === false)
    return (
      <View ref={ref} testID={testID} role="separator" style={[{ alignSelf: 'stretch', paddingVertical: 24 }, style]}>
        {line()}
      </View>
    )
  // The line next to the text is short, the other one takes the rest.
  const side = (at: 'left' | 'right') => <View style={orientation === at ? { width: 24 } : { flex: 1 }}>{line()}</View>
  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 }, style]}>
      {side('left')}
      <View style={{ flexShrink: 1, maxWidth: '60%' }}>
        <Content style={{ ...textStyle(theme, 16, { weight: '500' }), textAlign: 'center' }}>{children}</Content>
      </View>
      {side('right')}
    </View>
  )
})
