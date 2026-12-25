import { useEffect, useRef, useState } from 'react'
import { Animated, Easing } from 'react-native'
import { useIspaConfig } from '../config'
import type { IspaMotion } from '../theme/theme'

export type MotionName = 'instant' | 'fast' | 'base' | 'slow' | 'slower' | 'slowest'

export const curveOf = (motion: IspaMotion, name: 'standardCurve' | 'smoothCurve') => Easing.bezier(...motion[name])

export interface AnimatedToOptions {
  duration?: MotionName
  curve?: 'standardCurve' | 'smoothCurve'
  /** False for a value that moves a colour or a size: only transforms and opacity run on the native side. */
  native?: boolean
}

/** A value that moves to `target` whenever that changes. With less movement asked for it jumps there. */
export function useAnimatedTo(target: number, { duration = 'fast', curve = 'standardCurve', native = true }: AnimatedToOptions = {}): Animated.Value {
  const { theme, reducedMotion } = useIspaConfig()
  const [value] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    if (last.current === target) return
    last.current = target
    if (reducedMotion) return value.setValue(target)
    const running = Animated.timing(value, { toValue: target, duration: theme.motion[duration], easing: curveOf(theme.motion, curve), useNativeDriver: native })
    running.start()
    return () => running.stop()
  }, [target, value, theme, reducedMotion, duration, curve, native])
  return value
}
