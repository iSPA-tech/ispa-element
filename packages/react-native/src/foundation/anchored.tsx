import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Animated, I18nManager, Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native'
import { useIspaConfig } from '../config'
import { useInsets } from './insets'
import { curveOf } from './motion'
import type { ViewRef } from './touch'

/** Where a floating panel stands beside its control. It changes to the other side when there is no room. */
export type IspaPlacement = 'top' | 'topStart' | 'topEnd' | 'bottom' | 'bottomStart' | 'bottomEnd' | 'left' | 'right'

interface Rect {
  x: number
  y: number
  width: number
  height: number
}
type Size = Pick<Rect, 'width' | 'height'>
const EDGE = 8

/** The top left corner of a panel of `size` beside `anchor`, inside `room`. */
export function placeBeside(anchor: Rect, size: Size, room: Rect, placement: IspaPlacement, gap: number, rtl = false): { x: number; y: number } {
  const [right, bottom] = [room.x + room.width, room.y + room.height]
  const keep = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
  if (placement === 'left' || placement === 'right') {
    const before = anchor.x - gap - size.width
    const after = anchor.x + anchor.width + gap
    const x = placement === 'left' ? (before >= room.x ? before : after) : after + size.width <= right ? after : before
    return { x: keep(x, room.x, right - size.width), y: keep(anchor.y + (anchor.height - size.height) / 2, room.y, bottom - size.height) }
  }
  const above = anchor.y - gap - size.height
  const below = anchor.y + anchor.height + gap
  const y = placement.startsWith('top') ? (above >= room.y ? above : below) : below + size.height <= bottom ? below : above
  const atLeft = placement.endsWith('Start') !== rtl && !['top', 'bottom'].includes(placement)
  const x = ['top', 'bottom'].includes(placement) ? anchor.x + (anchor.width - size.width) / 2 : atLeft ? anchor.x : anchor.x + anchor.width - size.width
  return { x: keep(x, room.x, right - size.width), y: keep(y, room.y, bottom - size.height) }
}

export interface AnchoredProps {
  open: boolean
  onClose: () => void
  /** The control it stands beside. */
  anchor: RefObject<ViewRef | null>
  placement?: IspaPlacement
  gap?: number
  children: ReactNode
}

/** Shows its children beside a control, over everything else, moved so that they stay on the screen. A tap elsewhere asks to close. */
export function Anchored({ open, onClose, anchor, placement = 'bottom', gap = 8, children }: AnchoredProps) {
  const { theme, reducedMotion } = useIspaConfig()
  const insets = useInsets()
  const screen = useWindowDimensions()
  const [shown, setShown] = useState(false)
  const [from, setFrom] = useState<Rect | null>(null)
  const [size, setSize] = useState<Size | null>(null)
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!open) return
    anchor.current?.measureInWindow((x, y, width, height) => {
      setFrom({ x, y, width, height })
      setShown(true)
    })
  }, [open, anchor, screen.width, screen.height])

  const placed = from !== null && size !== null
  useEffect(() => {
    if (!shown || (open && !placed)) return
    const running = Animated.timing(progress, { toValue: open ? 1 : 0, duration: reducedMotion ? 0 : theme.motion.fast, easing: curveOf(theme.motion, 'smoothCurve'), useNativeDriver: true })
    running.start(({ finished }) => {
      if (!finished || open) return
      setShown(false)
      setSize(null)
    })
    return () => running.stop()
  }, [open, shown, placed, progress, theme, reducedMotion])

  if (!shown || !from) return null
  const room = {
    x: insets.left + EDGE,
    y: insets.top + EDGE,
    width: screen.width - insets.left - insets.right - 2 * EDGE,
    height: screen.height - insets.top - insets.bottom - 2 * EDGE,
  }
  const at = size ? placeBeside(from, size, room, placement, gap, I18nManager.isRTL) : { x: 0, y: 0 }
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="ispa-outside" />
      <Animated.View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        onLayout={({ nativeEvent: { layout } }) => setSize((old) => (old?.width === layout.width && old.height === layout.height ? old : { width: layout.width, height: layout.height }))}
        style={{
          position: 'absolute',
          // Left and top in both reading directions: the place is measured from there.
          left: I18nManager.isRTL ? undefined : at.x,
          right: I18nManager.isRTL ? at.x : undefined,
          top: at.y,
          maxWidth: Math.min(360, room.width),
          maxHeight: room.height,
          opacity: progress,
          transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
        }}
      >
        {children}
      </Animated.View>
    </Modal>
  )
}
