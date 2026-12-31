import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { Pressable, View, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext, IIcon } from './icon'
import type { IspaIconData } from './icons'
import { settleField } from './unsettled'

/** What a ref of a `View` holds. */
export type ViewRef = ComponentRef<typeof View>

/** What the finger, the mouse and the focus are doing to a control. */
export interface TouchState {
  pressed: boolean
  /** The focus of a hardware keyboard, which has to be seen. */
  focused: boolean
  /** A finger is on it or a mouse is over it. */
  active: boolean
}

export interface TouchProps extends Omit<PressableProps, 'children' | 'style' | 'ref'> {
  ref?: Ref<ViewRef>
  /** The least width and height; left out, those of the theme. A number is for both. */
  target?: number | { width: number; height: number }
  style?: StyleProp<ViewStyle>
  children: (state: TouchState) => ReactNode
}

/**
 * The behaviour of everything that can be pressed, with a touch target of at least 48 by 48. The drawing inside fills the width and stands in
 * the middle of the height; a drawing of a fixed width sets `alignSelf: 'center'`.
 *
 * A press settles the field that a person is typing into, before the handler runs, so that a Save button never sends an older value.
 *
 * The role and the states for a screen reader are the caller's.
 */
export function Touch({ ref, target, style, children, onPress, onLongPress, onFocus, onBlur, onHoverIn, onHoverOut, ...rest }: TouchProps) {
  const { theme } = useIspaConfig()
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const handlers = { onPress, onLongPress, disabled: rest.disabled }
  const latest = useRef(handlers)
  useEffect(() => void (latest.current = handlers))
  const settled = (name: 'onPress' | 'onLongPress') => (event: GestureResponderEvent) => {
    // The handler of the next render knows the new value.
    if (!settleField(() => !latest.current.disabled && latest.current[name]?.(event))) handlers[name]?.(event)
  }
  const least = typeof target === 'object' ? target : { width: target ?? theme.tapTarget, height: target ?? theme.tapTarget }
  return (
    <Pressable
      ref={ref}
      {...rest}
      onPress={onPress ? settled('onPress') : undefined}
      onLongPress={onLongPress ? settled('onLongPress') : undefined}
      onFocus={(event) => (setFocused(true), onFocus?.(event))}
      onBlur={(event) => (setFocused(false), onBlur?.(event))}
      onHoverIn={(event) => (setHovered(true), onHoverIn?.(event))}
      onHoverOut={(event) => (setHovered(false), onHoverOut?.(event))}
      style={[{ minWidth: least.width, minHeight: least.height, justifyContent: 'center' }, style]}
    >
      {({ pressed }) => children({ pressed, focused, active: !rest.disabled && (pressed || hovered) })}
    </Pressable>
  )
}

/** The outline of a control that has the focus of a keyboard: two pixels, two pixels away, without a place in the layout. */
export function FocusRing({ visible, radius, gap = 2 }: { visible: boolean; radius: number; gap?: number }) {
  const { theme } = useIspaConfig()
  if (!visible) return null
  const at = -(gap + 2)
  return (
    <View
      style={{ pointerEvents: 'none', position: 'absolute', top: at, bottom: at, left: at, right: at, borderWidth: 2, borderColor: theme.colors.focus, borderRadius: radius - at }}
    />
  )
}

export interface IconButtonProps {
  icon: IspaIconData | ReactNode
  /** What a screen reader says. */
  label: string
  onPress?: (event: GestureResponderEvent) => void
  disabled?: boolean
  /** The disc that is drawn. */
  size?: number
  iconSize?: number
  color?: string
  target?: TouchProps['target']
  style?: StyleProp<ViewStyle>
  accessibilityState?: PressableProps['accessibilityState']
}

/** A round button with an icon alone: close, clear, back. */
export function IconButton({ icon, label, onPress, disabled, size = 32, iconSize = 20, color, target, style, accessibilityState }: IconButtonProps) {
  const { theme } = useIspaConfig()
  const ink = disabled ? theme.colors.inkFaint : (color ?? theme.colors.inkMuted)
  return (
    <Touch
      onPress={onPress}
      disabled={disabled}
      target={target}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || undefined, ...accessibilityState }}
    >
      {({ active, focused }) => (
        <View style={{ alignSelf: 'center', width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
          {active && <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: ink, opacity: 0.12 }} />}
          <IconContext.Provider value={{ size: iconSize, color: ink }}>{isIcon(icon) ? <IIcon icon={icon} /> : icon}</IconContext.Provider>
          <FocusRing visible={focused} radius={size / 2} gap={0} />
        </View>
      )}
    </Touch>
  )
}
const isIcon = (icon: unknown): icon is IspaIconData => typeof icon === 'object' && icon !== null && 'path' in icon
