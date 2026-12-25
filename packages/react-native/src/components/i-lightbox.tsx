import { nextZoom, swipeDirection, wrapIndex } from '@ispa-tech/element-core/lightbox'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Animated, I18nManager, Image, PanResponder, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { announce } from '../foundation/announce'
import { useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons, type IspaIconData } from '../foundation/icons'
import { useInsets } from '../foundation/insets'
import { curveOf } from '../foundation/motion'
import { Panel } from '../foundation/panel'
import { Ring } from '../foundation/ring'
import { IconButton, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface ILightboxItem {
  src: string
  /** A smaller file for the grid. */
  thumb?: string
  /** What a screen reader says for the picture. */
  alt: string
  /** Under the open picture. */
  caption?: string
}

export interface ILightboxProps {
  items: ILightboxItem[]
  /** Thumbnails per row where there are 640 points or more: 2, 3 or 4. Narrower, there are two. */
  columns?: number
  /** Shape of every thumbnail, such as `4/3`. */
  ratio?: string
  /** Index of the open picture, or `null` when closed. Left out, the lightbox opens and closes by itself. */
  index?: number | null
  onIndexChange?: (index: number | null) => void
  onOpen?: () => void
  onClose?: () => void
  /** Of the grid. */
  style?: StyleProp<ViewStyle>
}

const ZOOM: IspaIconData = {
  path: 'M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9zm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z',
}
// The pictures stand on black in both themes.
const BLACK = '#000000'
const WHITE = '#ffffff'

/**
 * A grid of pictures that open over the whole screen, with a counter and a caption. A swipe to the side changes the picture and wraps at the
 * ends, a pinch or a double tap zooms, a drag down closes.
 *
 * Contract: packages/contracts/components/lightbox.md
 */
export function ILightbox({ items, columns = 3, ratio = '4/3', index, onIndexChange, onOpen, onClose, style }: ILightboxProps) {
  const { theme } = useIspaConfig()
  const screen = useWindowDimensions()
  const [wanted, setWanted] = useValue<number | null>(index, null, onIndexChange)
  const valid = (at: number | null) => (at !== null && Number.isInteger(at) && at >= 0 && at < items.length ? at : null)
  const current = valid(wanted)
  const open = current !== null
  // The picture that was open stays while the panel leaves.
  const [last, setLast] = useState(current ?? 0)
  if (current !== null && current !== last) setLast(current)
  const show = (at: number | null) => {
    if (valid(at) !== current) setWanted(valid(at))
  }
  const opened = useRef(onOpen)
  useEffect(() => void (opened.current = onOpen))
  useEffect(() => {
    if (open) opened.current?.()
  }, [open])
  const shown = Math.min(last, items.length - 1)
  const across = screen.width >= 640 ? columns : 2
  const [w, h] = ratio.split('/').map(Number)
  return (
    <>
      <View style={[{ alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', margin: -4 }, style]}>
        {items.map((item, at) => (
          <Touch key={at} onPress={() => show(at)} style={{ width: `${100 / across}%`, padding: 4 }} accessibilityRole="button" accessibilityLabel={item.alt}>
            {({ active, focused }) => (
              <Image
                source={{ uri: item.thumb || item.src }}
                resizeMode="cover"
                style={{
                  width: '100%',
                  aspectRatio: w && h ? w / h : 4 / 3,
                  borderRadius: theme.radius,
                  backgroundColor: theme.colors.surfaceSunken,
                  opacity: active ? 0.85 : 1,
                  borderWidth: focused ? 2 : 0,
                  borderColor: theme.colors.focus,
                }}
              />
            )}
          </Touch>
        ))}
      </View>
      {items.length > 0 && (
        <Panel open={open} side="center" onClose={() => show(null)} onClosed={onClose} label={items[shown]?.caption || items[shown]?.alt}>
          <Viewer items={items} index={shown} onIndex={show} />
        </Panel>
      )}
    </>
  )
}

/** One picture, with the ring while it loads and a sign when it cannot be shown. */
function Picture({ src, style, testID }: { src: string; style: ComponentProps<typeof Animated.Image>['style']; testID?: string }) {
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  return (
    <>
      <Animated.Image
        source={{ uri: src }}
        resizeMode="contain"
        onLoad={() => setState('shown')}
        onError={() => setState('failed')}
        style={style}
        testID={testID && `${testID}-picture`}
      />
      {state !== 'shown' && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} testID={testID && `${testID}-${state}`}>
          {state === 'loading' ? <Ring size={32} color={WHITE} /> : <IIcon icon={icons.image} size={48} color={WHITE} />}
        </View>
      )}
    </>
  )
}

interface Gesture {
  /** The scale and the place of the zoomed picture. */
  scale: number
  x: number
  y: number
  /** Where the fingers started, and what the picture was then. */
  from: { distance: number; scale: number; x: number; y: number; dx: number; dy: number }
  axis?: 'x' | 'y'
  /** Two fingers were on it, so lifting them is no tap. */
  pinched?: boolean
  tapped: number
}

function Viewer({ items, index, onIndex }: { items: ILightboxItem[]; index: number; onIndex: (index: number | null) => void }) {
  const { theme, t, reducedMotion } = useIspaConfig()
  const insets = useInsets()
  const screen = useWindowDimensions()
  const total = items.length
  // Counts on past both ends, so that the pictures beside the open one keep their place while it changes.
  const [page, setPage] = useState(index)
  if (wrapIndex(page, total) !== index) setPage(index)
  const [zoomed, setZoomed] = useState(false)
  const [stage, setStage] = useState({ width: screen.width, height: screen.height * 0.7 })
  const [move] = useState(() => ({ page: new Animated.Value(0), drag: new Animated.Value(0), scale: new Animated.Value(1), x: new Animated.Value(0), y: new Animated.Value(0) }))
  const gesture = useRef<Gesture>({ scale: 1, x: 0, y: 0, from: { distance: 0, scale: 1, x: 0, y: 0, dx: 0, dy: 0 }, tapped: 0 })
  // Right to left the next picture comes from the left.
  const ahead = I18nManager.isRTL ? -1 : 1
  const counter = t('ispa.lightbox.counter', '{n} of {total}', { n: index + 1, total })
  const item = items[index]!

  const timing = (value: Animated.Value, toValue: number) =>
    Animated.timing(value, { toValue, duration: reducedMotion ? 0 : theme.motion.base, easing: curveOf(theme.motion, 'smoothCurve'), useNativeDriver: true })

  /** Keeps the edges of the zoomed picture at or beyond those of the stage. */
  const place = (scale: number, x: number, y: number) => {
    const keep = (at: number, size: number) => Math.max(-((scale - 1) * size) / 2, Math.min(at, ((scale - 1) * size) / 2))
    Object.assign(gesture.current, { scale, x: keep(x, stage.width), y: keep(y, stage.height) })
    setZoomed(scale > 1.01)
  }
  const follow = () => {
    const { scale, x, y } = gesture.current
    move.scale.setValue(scale)
    move.x.setValue(x)
    move.y.setValue(y)
  }
  /** Between fitted and twice as large around a point, given from the middle of the stage. */
  const toggleZoom = (px = 0, py = 0) => {
    const scale = nextZoom(gesture.current.scale > 1.01 ? 2 : 1)
    place(scale, px * (1 - scale), py * (1 - scale))
    const { x, y } = gesture.current
    Animated.parallel([timing(move.scale, scale), timing(move.x, x), timing(move.y, y)]).start()
  }
  const turn = (by: number) => {
    if (total < 2) return
    timing(move.page, -by * ahead * stage.width).start(({ finished }) => {
      if (!finished) return
      setPage(page + by)
      onIndex(wrapIndex(page + by, total))
    })
  }

  const first = useRef(true)
  useLayoutEffect(() => {
    move.page.setValue(0)
    place(1, 0, 0)
    follow()
    if (first.current) first.current = false
    else announce(`${item.alt}, ${counter}`)
  }, [page])

  const latest = useRef({ place, follow, toggleZoom, turn, timing, onIndex, stage, total, ahead })
  useEffect(() => void (latest.current = { place, follow, toggleZoom, turn, timing, onIndex, stage, total, ahead }))
  const pan = useMemo(() => {
    const spread = (touches: readonly { pageX: number; pageY: number }[]) => Math.hypot(touches[0]!.pageX - touches[1]!.pageX, touches[0]!.pageY - touches[1]!.pageY)
    const back = () => {
      const { timing } = latest.current
      Animated.parallel([timing(move.page, 0), timing(move.drag, 0)]).start()
    }
    const start = (dx: number, dy: number, distance = 0) => {
      const { scale, x, y } = gesture.current
      gesture.current.from = { distance, scale, x, y, dx, dy }
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        gesture.current.axis = undefined
        gesture.current.pinched = false
        start(0, 0)
      },
      onPanResponderMove: (event, g) => {
        const touches = event.nativeEvent.touches
        const { from } = gesture.current
        const { place, follow, total } = latest.current
        if (touches.length > 1) {
          gesture.current.pinched = true
          if (!from.distance) return start(g.dx, g.dy, spread(touches))
          place(Math.max(1, Math.min((from.scale * spread(touches)) / from.distance, 4)), gesture.current.x, gesture.current.y)
          return follow()
        }
        // One finger again: it starts from where it is now.
        if (from.distance) return start(g.dx, g.dy)
        if (gesture.current.scale > 1.01) {
          place(gesture.current.scale, from.x + g.dx - from.dx, from.y + g.dy - from.dy)
          return follow()
        }
        if (!gesture.current.axis && Math.hypot(g.dx, g.dy) > 8) gesture.current.axis = Math.abs(g.dx) > Math.abs(g.dy) ? 'x' : 'y'
        if (gesture.current.axis === 'x' && total > 1) move.page.setValue(g.dx)
        if (gesture.current.axis === 'y') move.drag.setValue(Math.max(0, g.dy))
      },
      onPanResponderRelease: (event, g) => {
        const { toggleZoom, turn, onIndex, stage, ahead } = latest.current
        const { axis, scale } = gesture.current
        if (Math.hypot(g.dx, g.dy) < 8 && g.numberActiveTouches === 0 && !gesture.current.pinched) {
          const now = Date.now()
          const double = now - gesture.current.tapped < 300
          gesture.current.tapped = double ? 0 : now
          if (double) toggleZoom(event.nativeEvent.locationX - stage.width / 2, event.nativeEvent.locationY - stage.height / 2)
          return
        }
        if (scale > 1.01 || !axis) return
        if (axis === 'y') return g.dy > 100 || (g.dy > 0 && g.vy > 0.7) ? onIndex(null) : back()
        const direction = swipeDirection(g.dx, g.dy)
        if (direction && latest.current.total > 1) turn(direction * ahead)
        else back()
      },
      onPanResponderTerminate: back,
    })
  }, [move])

  const round = (icon: IspaIconData, label: string, onPress: () => void, selected?: boolean) => (
    <View style={{ borderRadius: 24, backgroundColor: '#00000080' }}>
      <IconButton icon={icon} label={label} onPress={onPress} color={WHITE} size={44} iconSize={24} accessibilityState={selected === undefined ? undefined : { selected }} />
    </View>
  )
  const side = (children: ReactNode, end: boolean) => (
    <View style={{ position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', ...(end ? { end: 8 } : { start: 8 }) }}>{children}</View>
  )
  const wide = screen.width >= 600 && total > 1
  const previous = I18nManager.isRTL ? icons.chevronRight : icons.chevronLeft
  const next = I18nManager.isRTL ? icons.chevronLeft : icons.chevronRight
  return (
    <View style={{ width: screen.width, height: screen.height, flexShrink: 1 }}>
      <StatusBar barStyle="light-content" animated />
      {/* The page behind shows through while the picture is pulled away. */}
      <Animated.View
        style={{
          position: 'absolute', top: 0, bottom: 0, start: 0, end: 0,
          backgroundColor: BLACK, opacity: move.drag.interpolate({ inputRange: [0, 240], outputRange: [1, 0.4], extrapolate: 'clamp' }),
        }}
      />
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, paddingStart: insets.left, paddingEnd: insets.right }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 8 }}>
          {round(ZOOM, t('ispa.lightbox.zoom', 'Zoom'), () => toggleZoom(), zoomed)}
          {round(icons.close, t('ispa.lightbox.close', 'Close'), () => onIndex(null))}
        </View>
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <View
            {...pan.panHandlers}
            onLayout={({ nativeEvent: { layout } }) => setStage({ width: layout.width, height: layout.height })}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={item.alt}
            accessibilityValue={{ text: counter }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent }) => turn(nativeEvent.actionName === 'increment' ? 1 : -1)}
            style={{ flex: 1 }}
            testID="ispa-lightbox-stage"
          >
            <Animated.View style={{ flex: 1, pointerEvents: 'none', transform: [{ translateY: move.drag }] }}>
              {(total > 1 ? [-1, 0, 1] : [0]).map((offset) => (
                <Animated.View
                  key={page + offset}
                  style={{ position: 'absolute', width: stage.width, height: stage.height, transform: [{ translateX: Animated.add(move.page, offset * ahead * stage.width) }] }}
                >
                  <Picture
                    src={items[wrapIndex(page + offset, total)]!.src}
                    style={{ width: stage.width, height: stage.height, transform: offset ? [] : [{ translateX: move.x }, { translateY: move.y }, { scale: move.scale }] }}
                    testID={offset ? undefined : 'ispa-lightbox'}
                  />
                </Animated.View>
              ))}
            </Animated.View>
          </View>
          {wide && side(round(previous, t('ispa.lightbox.prev', 'Previous image'), () => turn(-1)), false)}
          {wide && side(round(next, t('ispa.lightbox.next', 'Next image'), () => turn(1)), true)}
        </View>
        {/* Large text scrolls, so that the picture keeps its room. */}
        <ScrollView style={{ flexGrow: 0, maxHeight: screen.height * 0.3 }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 4 }}>
          {item.caption ? <Text style={[textStyle(theme, 15, { color: WHITE }), { textAlign: 'center' }]}>{item.caption}</Text> : null}
          <Text accessibilityLiveRegion="polite" style={[textStyle(theme, 13, { color: '#ffffffb3', tabular: true }), { textAlign: 'center' }]}>
            {counter}
          </Text>
        </ScrollView>
      </View>
    </View>
  )
}
