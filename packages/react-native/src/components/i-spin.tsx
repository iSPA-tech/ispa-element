import { memo, type ReactNode, type Ref } from 'react'
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useAnnounce } from '../foundation/announce'
import { useAnimatedTo } from '../foundation/motion'
import { Ring } from '../foundation/ring'
import type { IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface ISpinProps {
  ref?: Ref<ViewRef>
  /** True when left out. */
  spinning?: boolean
  /** Text under the ring. */
  tip?: ReactNode
  /** `small` (`xs`, `sm`), `default` or `large` (`lg`). */
  size?: IspaSize | 'small' | 'default' | 'large'
  /** Replaces the ring. */
  indicator?: ReactNode
  /** The content the ring stands over. It is dimmed and takes no presses while it spins. Left out, the ring stands alone. */
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

const DIAMETERS = { xs: 16, sm: 16, small: 16, base: 20, md: 20, default: 20, lg: 32, large: 32 }

/**
 * Loading ring, alone or over a block of content that is being loaded.
 *
 * Contract: packages/contracts/components/spin.md
 */
export const ISpin = memo(function ISpin({ ref, spinning = true, tip, size = 'base', indicator, children, style, testID }: ISpinProps) {
  const { theme, t } = useIspaConfig()
  const around = children !== undefined
  const opacity = useAnimatedTo(spinning ? 0.5 : 1, { duration: 'base' })
  const said = typeof tip === 'string' && tip ? tip : t('ispa.spin.loading', 'Loading')
  useAnnounce(spinning ? said : undefined)

  const ring = (
    <View
      ref={around ? undefined : ref}
      testID={around ? undefined : testID}
      accessible
      accessibilityLabel={said}
      accessibilityLiveRegion="polite"
      accessibilityState={{ busy: true }}
      style={[{ alignItems: 'center', gap: 8 }, !around && style]}
    >
      {indicator ?? <Ring size={DIAMETERS[size]} color={theme.colors.primaryInk} />}
      {tip ? <Content style={{ ...textStyle(theme, 15, { color: 'inkMuted' }), textAlign: 'center' }}>{tip}</Content> : null}
    </View>
  )
  if (!around) return spinning ? ring : null

  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch' }, style]}>
      {/* The same views with and without the ring, so that the content keeps its state. In a block with a height of its own the content can fill it. */}
      <Animated.View
        accessibilityElementsHidden={spinning}
        importantForAccessibility={spinning ? 'no-hide-descendants' : 'auto'}
        style={{ flexGrow: 1, flexShrink: 1, opacity, pointerEvents: spinning ? 'none' : 'auto' }}
      >
        {children}
      </Animated.View>
      {spinning && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>{ring}</View>}
    </View>
  )
})
