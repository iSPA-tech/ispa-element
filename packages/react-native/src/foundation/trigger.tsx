import { cloneElement, isValidElement, type ReactElement, type Ref } from 'react'
import { Pressable, type AccessibilityState, type GestureResponderEvent } from 'react-native'
import type { ViewRef } from './touch'

type Handler = (event?: GestureResponderEvent) => void
interface Given {
  onPress?: Handler
  onLongPress?: Handler
  accessibilityHint?: string
  accessibilityState?: AccessibilityState
}

export interface TriggerProps {
  ref?: Ref<ViewRef>
  /** One element, best a control with `onPress` and `onLongPress` such as an `IButton`. */
  children?: ReactElement
  onPress?: () => void
  onLongPress?: () => void
  expanded?: boolean
  hint?: string
}

/**
 * The element that opens a popover, a tooltip or a question. A control gets the handlers itself, so that a screen reader reaches them on it;
 * a drawing that takes no press is pressed through the view around it.
 */
export function Trigger({ ref, children, onPress, onLongPress, expanded, hint }: TriggerProps) {
  const own: Given = isValidElement<Given>(children) ? children.props : {}
  const both = (mine: Handler | undefined, theirs: Handler | undefined) => (mine ? (event?: GestureResponderEvent) => (theirs?.(event), mine()) : theirs)
  const child =
    isValidElement<Given>(children) &&
    cloneElement(children, {
      ...(onPress && { onPress: both(onPress, own.onPress) }),
      ...(onLongPress && { onLongPress: both(onLongPress, own.onLongPress) }),
      ...(expanded !== undefined && { accessibilityState: { ...own.accessibilityState, expanded } }),
      ...(hint && { accessibilityHint: [own.accessibilityHint, hint].filter(Boolean).join('. ') }),
    })
  return (
    <Pressable ref={ref} collapsable={false} accessible={false} focusable={false} onPress={onPress} onLongPress={onLongPress} style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
      {child}
    </Pressable>
  )
}
