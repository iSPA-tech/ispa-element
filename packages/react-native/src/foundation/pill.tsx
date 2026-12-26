import type { ReactNode, Ref } from 'react'
import { View, type GestureResponderEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { fade } from '../theme/color'
import { IconContext, IIcon } from './icon'
import { icons } from './icons'
import { Content } from './text'
import { FocusRing, Touch, type ViewRef } from './touch'

export interface PillProps {
  ref?: Ref<ViewRef>
  fill: string
  edge: string
  ink: string
  text: TextStyle
  minHeight: number
  radius: number
  /** At the start and the end. */
  padding: number
  /** Before the label. */
  leading?: ReactNode
  /** What a screen reader calls the cross. Left out, there is none. */
  closeLabel?: string
  onClose?: (event: GestureResponderEvent) => void
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * The drawing that a badge and a tag share: a small filled label that may end in a cross. The cross has a target of 48 by 48 which lies
 * over the end of the label, so the label stays as small as it is drawn.
 */
export function Pill({ ref, fill, edge, ink, text, minHeight, radius, padding, leading, closeLabel, onClose, children, style, testID }: PillProps) {
  const { theme } = useIspaConfig()
  const closes = closeLabel !== undefined
  const pill = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        maxWidth: '100%',
        gap: 4,
        minHeight,
        paddingStart: padding - 1,
        paddingEnd: closes ? 3 : padding - 1,
        marginEnd: closes ? 8 : 0,
        backgroundColor: fill,
        borderWidth: 1,
        borderColor: edge,
        borderRadius: radius,
      }}
    >
      <IconContext.Provider value={{ size: text.fontSize, color: ink }}>
        {leading}
        <Content style={{ ...text, flexShrink: 1 }}>{children}</Content>
      </IconContext.Provider>
      {closes && <View style={{ width: 16 }} />}
    </View>
  )
  // A row of its own keeps the label as wide as it is in a column, and leaves the parent of a row to place it.
  const root: ViewStyle = { flexDirection: 'row', maxWidth: '100%' }
  if (!closes)
    return (
      <View ref={ref} testID={testID} style={[root, style]}>
        {pill}
      </View>
    )
  return (
    <View ref={ref} testID={testID} style={[root, style]}>
      <View style={{ flexShrink: 1, minWidth: theme.tapTarget, minHeight: theme.tapTarget, justifyContent: 'center', alignItems: 'flex-start' }}>
        {pill}
        <Touch
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={{ position: 'absolute', end: 0, top: 0, bottom: 0, width: theme.tapTarget, paddingStart: 20, paddingEnd: 12 }}
        >
          {({ active, focused }) => (
            <View style={{ alignSelf: 'center', width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? fade(ink, 0.15) : 'transparent' }}>
              <IIcon icon={icons.close} size={12} color={ink} />
              <FocusRing visible={focused} radius={8} gap={0} />
            </View>
          )}
        </Touch>
      </View>
    </View>
  )
}
