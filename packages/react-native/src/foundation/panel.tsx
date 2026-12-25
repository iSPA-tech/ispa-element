import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Animated, I18nManager, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type PanResponderInstance } from 'react-native'
import { initialWindowMetrics, SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context'
import { useIspaConfig } from '../config'
import { floating, SCRIM, textStyle } from '../theme/theme'
import { icons } from './icons'
import { curveOf } from './motion'
import { MAX_SHEET_WIDTH } from './size'
import { IconButton } from './touch'

/** Where a panel comes from. `center` is a dialog. */
export type IspaSide = 'center' | 'bottom' | 'top' | 'left' | 'right'

const NONE: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 }
/** The space of the notch and of the home bar, also in an app without a `SafeAreaProvider`. */
export const useInsets = (): EdgeInsets => useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets ?? NONE

export interface PanelProps {
  open: boolean
  /** The back button, a tap on the dark area, the escape gesture of a screen reader or a drag back to its edge asks to close. */
  onClose: () => void
  /** The panel is gone, after its movement. */
  onClosed?: () => void
  side?: IspaSide
  /** False leaves only what the content offers to close it. */
  dismissible?: boolean
  /** What a screen reader says when it opens. */
  label?: string
  children: ReactNode
}

const Drag = createContext<PanResponderInstance['panHandlers'] | undefined>(undefined)

/** A panel over the page: a dialog in the middle or a surface that slides in from an edge, on a dark area. */
export function Panel({ open, onClose, onClosed, side = 'bottom', dismissible = true, label, children }: PanelProps) {
  const { theme, reducedMotion } = useIspaConfig()
  const screen = useWindowDimensions()
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  const [progress] = useState(() => new Animated.Value(0))
  const [drag] = useState(() => new Animated.Value(0))
  const extent = useRef(0)
  const latest = useRef({ onClose, onClosed })
  useEffect(() => void (latest.current = { onClose, onClosed }))

  useEffect(() => {
    if (!shown) return
    if (open) drag.setValue(0)
    const { motion } = theme
    const running = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reducedMotion ? 0 : open && side !== 'center' ? motion.slow : motion.base,
      easing: curveOf(motion, 'smoothCurve'),
      useNativeDriver: true,
    })
    running.start(({ finished }) => {
      if (!finished || open) return
      setShown(false)
      latest.current.onClosed?.()
    })
    return () => running.stop()
  }, [open, shown, side, progress, drag, theme, reducedMotion])

  const vertical = side === 'bottom' || side === 'top'
  const sign = side === 'bottom' || side === 'right' ? 1 : -1
  const pan = useMemo(() => {
    const along = (g: { dx: number; dy: number }) => (vertical ? g.dy : g.dx) * sign
    const back = () => Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: true }).start()
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => along(g) > 6 && Math.abs(vertical ? g.dy : g.dx) > Math.abs(vertical ? g.dx : g.dy),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, along(g)) * sign),
      onPanResponderRelease: (_, g) => {
        const speed = (vertical ? g.vy : g.vx) * sign
        if (speed > 0.6 || (speed > -0.6 && along(g) > extent.current * 0.4)) latest.current.onClose()
        else back()
      },
      onPanResponderTerminate: back,
    })
  }, [drag, sign, vertical])

  if (!shown) return null
  const far = vertical ? screen.height : screen.width
  const slide = progress.interpolate({ inputRange: [0, 1], outputRange: [far * sign, 0] })
  const draggable = dismissible && side !== 'center'
  const close = dismissible ? onClose : undefined
  // `flex-start` is the right edge where the text runs from right to left.
  const [atLeft, atRight] = I18nManager.isRTL ? (['flex-end', 'flex-start'] as const) : (['flex-start', 'flex-end'] as const)
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => close?.()} supportedOrientations={['portrait', 'landscape']}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM, opacity: progress }]} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={{
          flex: 1,
          justifyContent: side === 'bottom' ? 'flex-end' : side === 'top' ? 'flex-start' : 'center',
          alignItems: side === 'left' ? atLeft : side === 'right' ? atRight : 'center',
        }}
      >
        {/* Not for a screen reader, which closes with the back button, the escape gesture or a button of the content. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="ispa-scrim" />
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          role="dialog"
          aria-modal
          onAccessibilityEscape={close}
          onLayout={({ nativeEvent: { layout } }) => (extent.current = vertical ? layout.height : layout.width)}
          {...(draggable && !vertical ? pan.panHandlers : undefined)}
          style={[
            { maxWidth: '100%', maxHeight: '100%' },
            vertical && { width: '100%', alignItems: 'center' },
            (side === 'left' || side === 'right') && { height: '100%' },
            side === 'center'
              ? { opacity: progress, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }
              : { transform: [vertical ? { translateY: Animated.add(slide, drag) } : { translateX: Animated.add(slide, drag) }] },
          ]}
        >
          <Drag.Provider value={draggable && vertical ? pan.panHandlers : undefined}>{children}</Drag.Provider>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export interface SheetProps {
  title?: string
  /** Under the title and above the body, where it stays: a search field. */
  header?: ReactNode
  /** Under the body, where it stays. */
  footer?: ReactNode
  /** False for a body that is a list and scrolls by itself. */
  scrolls?: boolean
  /** The space at the sides of the body. */
  padding?: number
  /** Shows a close button. */
  onClose?: () => void
  children?: ReactNode
}

/**
 * The surface of a sheet from the bottom, inside a `Panel`: round corners at the top, a handle, a title with a close button, a body that
 * scrolls and a footer that stays. A drag on the handle or the title closes it.
 */
export function Sheet({ title, header, footer, scrolls = true, padding = 20, onClose, children }: SheetProps) {
  const { theme, t } = useIspaConfig()
  const insets = useInsets()
  const { height } = useWindowDimensions()
  const drag = useContext(Drag)
  return (
    <View
      style={[
        floating(theme),
        {
          width: '100%',
          maxWidth: MAX_SHEET_WIDTH,
          maxHeight: Math.min(height * 0.9, height - insets.top - 8),
          backgroundColor: theme.colors.surface,
          borderTopLeftRadius: theme.cardRadius + 4,
          borderTopRightRadius: theme.cardRadius + 4,
        },
      ]}
    >
      <View {...drag}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, marginVertical: 8, borderRadius: 2, backgroundColor: theme.colors.borderStrong }} />
        {(title !== undefined || onClose) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: 20, paddingEnd: onClose ? 8 : 20, paddingBottom: onClose ? 0 : 12 }}>
            <Text accessibilityRole="header" style={[textStyle(theme, 18, { weight: '600' }), { flex: 1 }]}>
              {title}
            </Text>
            {onClose && <IconButton icon={icons.close} label={t('ispa.native.close', 'Close')} onPress={onClose} />}
          </View>
        )}
      </View>
      {header && <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>{header}</View>}
      {scrolls ? (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: padding }}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flexShrink: 1, paddingHorizontal: padding }}>{children}</View>
      )}
      {footer && <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>{footer}</View>}
      <View style={{ height: insets.bottom + 16 }} />
    </View>
  )
}
