import { cssColor } from '@ispa-tech/element-core/safe'
import { createContext, useContext, type ReactNode } from 'react'
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { flatChildren } from '../foundation/figures'
import { Content } from '../foundation/text'
import { textStyle } from '../theme/theme'

const Place = createContext({ progress: false, last: true })

export interface ITimelineProps {
  /** The dots and the line take the primary colour, as of a list that is read to its end. */
  progress?: boolean
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A list of events in order, each with a coloured dot on a line.
 *
 * Contract: packages/contracts/components/timeline.md
 */
export function ITimeline({ progress = false, children, style, testID }: ITimelineProps) {
  const items = flatChildren(children)
  return (
    <View testID={testID} role="list" style={style}>
      {items.map(([key, item], i) => (
        <Place.Provider key={key} value={{ progress, last: i === items.length - 1 }}>
          {item}
        </Place.Provider>
      ))}
    </View>
  )
}

export interface ITimelineItemProps {
  /** `blue`, `green`, `red`, `gray`, `processing`, `success`, `warning`, `error`, or a hex or rgb colour; anything else is `blue`. Not used with `progress`. */
  color?: string
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

export function ITimelineItem({ color = 'blue', children, style, testID }: ITimelineItemProps) {
  const { theme } = useIspaConfig()
  const { colors } = theme
  const { progress, last } = useContext(Place)
  const named: Record<string, string> = {
    blue: colors.info, processing: colors.info, green: colors.success, success: colors.success,
    red: colors.danger, error: colors.danger, warning: colors.warning, gray: colors.borderStrong,
  }
  const dot = progress ? colors.primary : (named[color] ?? cssColor(color) ?? colors.info)
  const text = textStyle(theme, 15, { height: 1.45 })
  // The middle of the first line of text.
  const middle = (text.lineHeight! * useWindowDimensions().fontScale) / 2
  return (
    <View testID={testID} role="listitem" style={[{ paddingStart: 26, paddingBottom: last ? 0 : 20 }, style]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width: 14 }}>
        {/* It runs into the next item, up to its dot. */}
        {!last && <View style={{ position: 'absolute', start: 6, width: 2, top: middle + 8, bottom: 8 - middle, backgroundColor: progress ? colors.primary : colors.border }} />}
        <View testID="ispa-timeline-dot" style={{ position: 'absolute', start: 2, top: middle - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: dot }} />
      </View>
      <Content style={text}>{children}</Content>
    </View>
  )
}
