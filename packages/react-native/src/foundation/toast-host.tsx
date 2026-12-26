import { createToastQueue, type Toast, type ToastVariant } from '@ispa-tech/element-core/toast-queue'
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { IButton } from '../components/i-button'
import { useIspaConfig } from '../config'
import { floating, textStyle } from '../theme/theme'
import { createDrag } from './drag'
import { IIcon } from './icon'
import { icons, statusIcon } from './icons'
import { useInsets } from './insets'
import { curveOf } from './motion'
import { Ring } from './ring'
import { Content } from './text'
import { IconButton } from './touch'

export type ToastPosition = 'bottom' | 'top'
export interface ToastInsets {
  top?: number
  bottom?: number
}

/** One queue for the app. Its timers start when a toaster listens. */
export const queue = createToastQueue<ReactNode>()

interface Item {
  toast: Toast<ReactNode>
  /** Out of the queue and still on its way off the screen. */
  leaving: boolean
}
interface Host {
  root: boolean
  position?: ToastPosition
}

let state: { items: Item[]; hosts: Host[] } = { items: [], hosts: [] }
const listeners = new Set<() => void>()
const said = new Map<string, ReactNode>()
/** The toasts that have moved in, which do not do it again in another host. */
const entered = new Set<string>()
let unsubscribe: (() => void) | undefined

function set(next: Partial<typeof state>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}
const listen = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
const read = () => state

function changed(list: Toast<ReactNode>[]) {
  const now = new Map(list.map((toast) => [toast.id, toast]))
  const before = new Set(state.items.map((item) => item.toast.id))
  for (const toast of list) {
    if (said.get(toast.id) === toast.content) continue
    said.set(toast.id, toast.content)
    if (typeof toast.content === 'string') AccessibilityInfo.announceForAccessibility(toast.content)
  }
  for (const id of said.keys()) if (!now.has(id)) said.delete(id)
  set({
    items: [
      ...state.items.map(({ toast }) => ({ toast: now.get(toast.id) ?? toast, leaving: !now.has(toast.id) })),
      ...list.filter((toast) => !before.has(toast.id)).map((toast) => ({ toast, leaving: false })),
    ],
  })
}

function gone(id: string) {
  entered.delete(id)
  set({ items: state.items.filter((item) => item.toast.id !== id || !item.leaving) })
}

/** Adds a host: a root goes under the others, the host of an open panel on top. The queue is heard while there is a root. */
function mount(host: Host) {
  set({ hosts: host.root ? [host, ...state.hosts] : [...state.hosts, host] })
  if (host.root) unsubscribe ??= queue.subscribe(changed)
  return () => {
    set({ hosts: state.hosts.filter((other) => other !== host) })
    if (state.hosts.some((other) => other.root)) return
    unsubscribe?.()
    unsubscribe = undefined
    said.clear()
    entered.clear()
    set({ items: [] })
  }
}

/**
 * Draws the toasts where it stands. A React Native `Modal` is a window above the app, so each open panel has a host of its own, and only the
 * one mounted last draws. Without a root host, which is the toaster, nothing is drawn.
 */
export function ToastHost({ root = false, position, insets: free }: { root?: boolean; position?: ToastPosition; insets?: ToastInsets }) {
  const [host, setHost] = useState<Host | null>(null)
  useEffect(() => {
    const own = { root, position }
    setHost(own)
    return mount(own)
  }, [root, position])
  const { items, hosts } = useSyncExternalStore(listen, read, read)
  const insets = useInsets()
  const base = hosts.find((other) => other.root)
  if (!base || hosts.at(-1) !== host) return null
  const top = base.position === 'top'
  return (
    // Also there without toasts: it has to hear the keyboard open to stay above it.
    <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={[StyleSheet.absoluteFill, { pointerEvents: 'box-none', zIndex: 1000 }]}>
      <View
        style={{
          flex: 1,
          pointerEvents: 'box-none',
          alignItems: 'center',
          justifyContent: top ? 'flex-start' : 'flex-end',
          gap: 8,
          paddingTop: insets.top + (free?.top ?? 0) + 12,
          paddingBottom: insets.bottom + (free?.bottom ?? 0) + 12,
          paddingStart: 12,
          paddingEnd: 12,
        }}
      >
        {items.map((item) => (
          <Card key={item.toast.id} {...item} top={top} />
        ))}
      </View>
    </KeyboardAvoidingView>
  )
}

const TONES = { info: 'infoInk', success: 'successInk', warning: 'warningInk', danger: 'dangerInk', loading: 'inkMuted' } as const satisfies Record<ToastVariant, string>

function Card({ toast, leaving, top }: Item & { top: boolean }) {
  const { theme, t, reducedMotion } = useIspaConfig()
  const { id, action, variant } = toast
  const [progress] = useState(() => new Animated.Value(entered.has(id) ? 1 : 0))
  const [drag] = useState(() => new Animated.ValueXY())

  useEffect(() => {
    if (leaving && reducedMotion) return gone(id)
    if (!leaving) entered.add(id)
    const { motion } = theme
    const running = Animated.timing(progress, {
      toValue: leaving ? 0 : 1,
      duration: reducedMotion ? 0 : leaving ? motion.fast : motion.slow,
      easing: curveOf(motion, leaving ? 'standardCurve' : 'smoothCurve'),
      useNativeDriver: true,
    })
    running.start(({ finished }) => finished && leaving && gone(id))
    return () => running.stop()
  }, [id, leaving, progress, theme, reducedMotion])
  // A finger may still be on it when it goes to another host.
  useEffect(() => () => queue.resume(id), [id])

  const pan = useMemo(() => {
    const away = top ? -1 : 1
    const back = () => Animated.spring(drag, { toValue: { x: 0, y: 0 }, bounciness: 0, useNativeDriver: true }).start()
    return createDrag({
      starts: (g) => (Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy)) || g.dy * away > 6,
      onMove: (g) => drag.setValue({ x: g.dx, y: Math.max(0, g.dy * away) * away }),
      onEnd: (g) => (Math.abs(g.dx) > 80 || g.dy * away > 40 || Math.hypot(g.vx, g.vy) > 0.7 ? queue.dismiss(id) : back()),
      onCancel: back,
    })
  }, [drag, id, top])

  const color = theme.colors[TONES[variant]]
  return (
    <Animated.View
      {...pan}
      onTouchStart={() => queue.pause(id)}
      onTouchEnd={() => queue.resume(id)}
      onTouchCancel={() => queue.resume(id)}
      testID="ispa-toast"
      style={[
        floating(theme),
        {
          width: '100%',
          maxWidth: 384,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingStart: 14,
          paddingEnd: 4,
          backgroundColor: theme.colors.surface,
          borderRadius: theme.cardRadius,
          borderWidth: 1,
          borderColor: theme.colors.border,
          pointerEvents: leaving ? 'none' : 'auto',
          opacity: progress,
          transform: [{ translateX: drag.x }, { translateY: Animated.add(drag.y, progress.interpolate({ inputRange: [0, 1], outputRange: [top ? -24 : 24, 0] })) }],
        },
      ]}
    >
      {variant === 'loading' ? <Ring size={20} color={color} /> : <IIcon icon={statusIcon(variant)} size={20} color={color} />}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          alignContent: 'center',
          justifyContent: 'space-between',
          columnGap: 8,
          minHeight: 48,
          paddingVertical: 4,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Content style={textStyle(theme, 15)}>{toast.content}</Content>
        </View>
        {action && (
          <IButton variant="link" size="sm" onPress={() => (action.onClick?.(), queue.dismiss(id))}>
            {action.label}
          </IButton>
        )}
      </View>
      <IconButton icon={icons.close} label={t('ispa.toast.dismiss', 'Dismiss')} iconSize={18} onPress={() => queue.dismiss(id)} />
    </Animated.View>
  )
}
