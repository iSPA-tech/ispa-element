import { memo, useEffect, useId, useState, type ReactNode, type Ref } from 'react'
import { Animated, Easing, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useIspaConfig } from '../config'
import { useAnnounce } from '../foundation/announce'
import type { ViewRef } from '../foundation/touch'

export interface ISkeletonProps {
  ref?: Ref<ViewRef>
  /** Number of text lines; the last of several is shorter. */
  lines?: number
  /** Round block before the lines. */
  avatar?: boolean
  /** False shows the children instead. */
  loading?: boolean
  /** Whether the band moves. It never does when the system asks for less movement. */
  active?: boolean
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/** One grey block, with a lighter band that runs over it. */
function Block({ sweep, width, height, radius }: { sweep?: Animated.Value; width: DimensionValue; height: number; radius: number }) {
  const { theme } = useIspaConfig()
  const [across, setAcross] = useState(0)
  const id = `ispa-band-${useId().replace(/\W/g, '')}`
  return (
    <View onLayout={(event) => setAcross(event.nativeEvent.layout.width)} style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: theme.colors.border }}>
      {sweep && across > 0 && (
        <Animated.View style={{ width: across, height, transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-across, across] }) }] }}>
          <Svg width={across} height={height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={theme.colors.surfaceSunken} stopOpacity="0" />
                <Stop offset="0.5" stopColor={theme.colors.surfaceSunken} stopOpacity="1" />
                <Stop offset="1" stopColor={theme.colors.surfaceSunken} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width={across} height={height} fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  )
}

/**
 * Grey lines with a moving band that stand in for content while it loads.
 *
 * Contract: packages/contracts/components/skeleton.md
 */
export const ISkeleton = memo(function ISkeleton({ ref, lines = 3, avatar, loading = true, active = true, children, style, testID }: ISkeletonProps) {
  const { t, reducedMotion } = useIspaConfig()
  const [sweep] = useState(() => new Animated.Value(0))
  const moves = loading && active && !reducedMotion
  const said = t('ispa.skeleton.loading', 'Loading')
  useAnnounce(loading ? said : undefined)
  useEffect(() => {
    if (!moves) return
    const loop = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: true, isInteraction: false }))
    loop.start()
    return () => loop.stop()
  }, [moves, sweep])

  if (!loading) return <>{children}</>
  const count = Math.max(1, Math.trunc(lines) || 1)
  const band = moves ? sweep : undefined
  return (
    <View
      ref={ref}
      testID={testID}
      accessible
      accessibilityLabel={said}
      accessibilityLiveRegion="polite"
      accessibilityState={{ busy: true }}
      style={[{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, style]}
    >
      {avatar && <Block sweep={band} width={40} height={40} radius={20} />}
      <View style={{ flex: 1, gap: 10, paddingVertical: 4 }}>
        {Array.from({ length: count }, (_, i) => (
          <Block key={i} sweep={band} width={count > 1 && i === count - 1 ? '60%' : '100%'} height={12} radius={4} />
        ))}
      </View>
    </View>
  )
})
