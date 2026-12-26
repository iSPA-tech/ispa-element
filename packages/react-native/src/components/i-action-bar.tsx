import { useEffect, useState, type ReactNode, type Ref } from 'react'
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useAnnounce } from '../foundation/announce'
import { curveOf } from '../foundation/motion'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { floating, textStyle } from '../theme/theme'

export interface IActionBarProps {
  ref?: Ref<ViewRef>
  /** Whether the bar is shown. */
  open?: boolean
  /** `unsaved` or `bulk`: which message is used when there are no children. */
  variant?: 'unsaved' | 'bulk'
  /** How many rows are selected; used by `bulk`. */
  count?: number
  /** Takes the place of the message of the variant. */
  children?: ReactNode
  /** The buttons. They wrap under the message on a narrow screen. */
  actions?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A bar that offers the next step for unsaved changes or for the rows that are selected. It does not place itself: put it at the bottom of
 * the screen over the content, keep it above the home bar with the bottom inset, and give the content room below while it is open.
 *
 * Contract: packages/contracts/components/action-bar.md
 */
export function IActionBar({ ref, open = false, variant = 'unsaved', count = 0, children, actions, style, testID }: IActionBarProps) {
  const { theme, t, reducedMotion } = useIspaConfig()
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  const [progress] = useState(() => new Animated.Value(open ? 1 : 0))
  useEffect(() => {
    if (!shown) return
    const running = Animated.timing(progress, { toValue: open ? 1 : 0, duration: reducedMotion ? 0 : theme.motion.base, easing: curveOf(theme.motion, 'smoothCurve'), useNativeDriver: true })
    running.start(({ finished }) => finished && !open && setShown(false))
    return () => running.stop()
  }, [open, shown, progress, reducedMotion, theme])

  const text = variant === 'bulk' ? t('ispa.action-bar.selected', '{n} selected', { n: Number.isFinite(count) ? count : 0 }) : t('ispa.action-bar.unsaved', 'You have unsaved changes')
  const message = children ?? text
  useAnnounce(open && typeof message === 'string' ? message : undefined)
  if (!shown) return null

  return (
    // A bar that is leaving takes no presses and is not read.
    <Animated.View
      ref={ref}
      testID={testID}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[
        {
          width: '100%',
          maxWidth: 672,
          alignSelf: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: 12,
          rowGap: 8,
          padding: 12,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.cardRadius,
          pointerEvents: open ? 'auto' : 'none',
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
        floating(theme),
        style,
      ]}
    >
      <View accessible={typeof message === 'string'} accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>
        <Content style={textStyle(theme, 15, { weight: '500' })}>{message}</Content>
      </View>
      {actions ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>{actions}</View> : null}
    </Animated.View>
  )
}
