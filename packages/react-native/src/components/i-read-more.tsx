import { useState, type ReactNode } from 'react'
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FocusRing, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IReadMoreProps {
  /** How many lines show while collapsed. */
  lines?: number
  moreLabel?: string
  lessLabel?: string
  /** Plain text, or `Text` elements. */
  children?: ReactNode
  textStyle?: StyleProp<TextStyle>
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Text cut to a number of lines, with a button that shows the rest and takes it back. Text that fits has no button.
 *
 * Contract: packages/contracts/components/read-more.md
 */
export function IReadMore({ lines = 3, moreLabel, lessLabel, children, textStyle: given, style, testID }: IReadMoreProps) {
  const { theme, t } = useIspaConfig()
  const [open, setOpen] = useState(false)
  const [full, setFull] = useState(0)
  const [cut, setCut] = useState(0)
  const look = [textStyle(theme, 16, { height: 1.5 }), given]
  return (
    <View testID={testID} style={style}>
      <View style={{ overflow: 'hidden' }}>
        <Text numberOfLines={open ? undefined : lines} onLayout={open ? undefined : (event) => setCut(event.nativeEvent.layout.height)} style={look}>
          {children}
        </Text>
        {/* The whole text, unseen: taller than the cut one when something is left out. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ position: 'absolute', top: 0, start: 0, end: 0, opacity: 0, pointerEvents: 'none' }}>
          <Text testID="ispa-read-more-full" onLayout={(event) => setFull(event.nativeEvent.layout.height)} style={look}>
            {children}
          </Text>
        </View>
      </View>
      {(open || full > cut + 1) && cut > 0 && (
        <Touch onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ alignSelf: 'flex-start' }}>
          {({ active, focused }) => (
            <View>
              <Text style={[textStyle(theme, 15, { weight: '500', color: 'primaryInk' }), active && { textDecorationLine: 'underline' }]}>
                {open ? lessLabel || t('ispa.read-more.less', 'Show less') : moreLabel || t('ispa.read-more.more', 'Read more')}
              </Text>
              <FocusRing visible={focused} radius={4} />
            </View>
          )}
        </Touch>
      )}
    </View>
  )
}
