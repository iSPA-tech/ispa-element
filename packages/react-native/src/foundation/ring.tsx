import { useContext, useEffect, useState } from 'react'
import { Animated, Easing } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext } from './icon'

/** The turning ring of everything that loads. It is a drawing: what a screen reader says is the caller's. */
export function Ring({ size, color }: { size?: number; color?: string }) {
  const { theme, reducedMotion } = useIspaConfig()
  const around = useContext(IconContext)
  const side = size ?? around.size ?? 24
  const [turn] = useState(() => new Animated.Value(0))
  useEffect(() => {
    // With less movement the ring stands still. It has a gap, so it still reads as loading.
    if (reducedMotion) return
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false }))
    loop.start()
    return () => loop.stop()
  }, [reducedMotion, turn])
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: side,
        height: side,
        borderRadius: side / 2,
        borderWidth: Math.max(1.5, side / 9),
        borderColor: color ?? around.color ?? theme.colors.primaryInk,
        borderTopColor: 'transparent',
        transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    />
  )
}
