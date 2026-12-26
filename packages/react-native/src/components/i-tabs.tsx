import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { Animated, AppState, Easing, I18nManager, ScrollView, Text, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useValue } from '../foundation/field'
import { IconContext } from '../foundation/icon'
import { useAnimatedTo } from '../foundation/motion'
import type { IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, IconButton, Touch, type ViewRef } from '../foundation/touch'
import { fade } from '../theme/color'
import { textStyle } from '../theme/theme'

export interface ITabItem {
  key: string
  label: string
  /** Before the label. */
  icon?: ReactNode
  children?: ReactNode
  disabled?: boolean
}

export interface ITabsProps {
  ref?: Ref<ViewRef>
  items: ITabItem[]
  activeKey?: string
  defaultActiveKey?: string
  onChange?: (key: string) => void
  /** A line under the chosen tab, or boxes. */
  type?: 'line' | 'card'
  /** `xs` and `sm` are the small bar, `md` and `lg` the large one. */
  size?: IspaSize
  /** Chooses the next tab every `interval`, with a pause button. It stops for good at a press on the bar, and never runs with reduced motion. */
  autoplay?: boolean
  /** Milliseconds. */
  interval?: number
  /** The name of the tab bar. */
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

/** The line under the chosen tab, which slides from one to the next. */
function Ink({ offset, width }: { offset: number; width: number }) {
  const { theme } = useIspaConfig()
  const x = useAnimatedTo((I18nManager.isRTL ? -1 : 1) * offset, { duration: 'base' })
  return <Animated.View style={{ position: 'absolute', bottom: 0, start: 0, width, height: 2, backgroundColor: theme.colors.primary, transform: [{ translateX: x }] }} />
}

const PLAY = { path: 'M7 5l8 5-8 5z' }
const PAUSE = { path: 'M7.5 5v10M12.5 5v10', stroke: 2 }

/**
 * Panels that share one place on the page, with a bar of tabs on top that scrolls sideways when it does not fit. A panel is built the first
 * time its tab is chosen and then kept.
 *
 * Contract: packages/contracts/components/tabs.md
 */
export function ITabs({ ref, items, activeKey, defaultActiveKey, onChange, type = 'line', size = 'base', autoplay = false, interval = 6000, label, style, testID }: ITabsProps) {
  const { theme, t, reducedMotion } = useIspaConfig()
  const c = theme.colors
  const [own, setOwn] = useValue(activeKey, defaultActiveKey ?? '', onChange)
  const first = items.findIndex((item) => !item.disabled)
  const wanted = items.findIndex((item) => item.key === own)
  // A key that matches no tab shows the first enabled one.
  const active = wanted >= 0 ? wanted : first
  const current = items[active]?.key
  const [built, setBuilt] = useState<string[]>([])
  if (current !== undefined && !built.includes(current)) setBuilt([...built, current])

  const card = type === 'card'
  const gap = card ? 2 : 8
  const [widths, setWidths] = useState<Record<string, number>>({})
  const width = widths[current ?? ''] ?? 0
  const offset = items.slice(0, Math.max(0, active)).reduce((sum, item) => sum + (widths[item.key] ?? 0) + gap, 0)

  const scroll = useRef<ScrollViewInstance>(null)
  const room = useRef(0)
  useEffect(() => {
    if (width) scroll.current?.scrollTo({ x: Math.max(0, offset - (room.current - width) / 2), animated: !reducedMotion })
  }, [offset, width, reducedMotion])

  const plays = autoplay && !reducedMotion
  const [stopped, setStopped] = useState(false)
  const [touched, setTouched] = useState(false)
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!plays) return
    const watching = AppState.addEventListener('change', (state) => setAway(state !== 'active'))
    return () => watching.remove()
  }, [plays])
  const running = plays && !stopped && !touched && !away
  const [timer] = useState(() => new Animated.Value(0))
  const advance = useRef(() => {})
  useEffect(() => {
    advance.current = () => {
      for (let i = 1; i < items.length; i++) {
        const next = items[(active + i) % items.length]!
        if (!next.disabled) return setOwn(next.key)
      }
    }
  })
  useEffect(() => {
    if (!running) return
    timer.setValue(0)
    const filling = Animated.timing(timer, { toValue: 1, duration: interval, easing: Easing.linear, useNativeDriver: true, isInteraction: false })
    filling.start(({ finished }) => finished && advance.current())
    return () => {
      filling.stop()
      timer.setValue(0)
    }
  }, [running, active, interval, timer])

  const [fontSize, padding] = size === 'xs' || size === 'sm' ? [14, 8] : size === 'base' ? [15, 12] : [17, 16]
  const side = { borderColor: c.border, borderTopWidth: 1, borderStartWidth: 1, borderEndWidth: 1 }

  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch' }, style]}>
      <View>
        <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, height: 1, backgroundColor: c.border }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <ScrollView
            ref={scroll}
            horizontal
            showsHorizontalScrollIndicator={false}
            onLayout={(event) => (room.current = event.nativeEvent.layout.width)}
            style={{ flex: 1 }}
          >
            <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', gap }}>
              {items.map((item, index) => {
                const selected = index === active
                const ink = item.disabled ? c.inkFaint : selected ? c.primaryInk : c.ink
                return (
                  <Touch
                    key={item.key}
                    onPress={() => {
                      // The person takes over.
                      if (autoplay) setStopped(true)
                      if (!selected) setOwn(item.key)
                    }}
                    onLayout={(event) => {
                      const measured = event.nativeEvent.layout.width
                      setWidths((all) => (all[item.key] === measured ? all : { ...all, [item.key]: measured }))
                    }}
                    disabled={item.disabled}
                    accessibilityRole="tab"
                    accessibilityState={{ selected, disabled: item.disabled || undefined }}
                  >
                    {({ active: pressed, focused }) => (
                      <View
                        style={[
                          {
                            minHeight: theme.tapTarget,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            paddingHorizontal: card ? 16 : 12,
                            paddingVertical: padding,
                          },
                          !card && { backgroundColor: pressed ? fade(c.ink, 0.06) : 'transparent' },
                          // The chosen box is open at the bottom: it covers the line of the bar.
                          card && [side, { borderTopStartRadius: 8, borderTopEndRadius: 8, borderBottomWidth: selected ? 0 : 1, backgroundColor: selected ? c.surface : c.surfaceSunken }],
                        ]}
                      >
                        <IconContext.Provider value={{ size: 18, color: ink }}>{item.icon}</IconContext.Provider>
                        <Text style={textStyle(theme, fontSize, { weight: '500', color: ink })}>{item.label}</Text>
                        <FocusRing visible={focused} radius={theme.radius} gap={-4} />
                      </View>
                    )}
                  </Touch>
                )
              })}
              {!card && width > 0 && <Ink offset={offset} width={width} />}
              {plays && !stopped && width > 0 && (
                <View style={{ position: 'absolute', bottom: card ? 1 : 0, start: offset, width, height: 3, overflow: 'hidden', pointerEvents: 'none' }}>
                  <Animated.View
                    style={{ height: 3, backgroundColor: c.focus, transform: [{ translateX: timer.interpolate({ inputRange: [0, 1], outputRange: [I18nManager.isRTL ? width : -width, 0] }) }] }}
                  />
                </View>
              )}
            </View>
          </ScrollView>
          {plays && (
            <IconButton
              icon={stopped ? PLAY : PAUSE}
              label={stopped ? t('ispa.tabs.play', 'Play') : t('ispa.tabs.pause', 'Pause')}
              accessibilityState={{ selected: stopped }}
              onPress={() => setStopped(!stopped)}
            />
          )}
        </View>
      </View>
      {items.some((item) => item.children !== undefined) && (
        // The tabs wait while a finger is on the panel.
        <View onTouchStart={() => setTouched(true)} onTouchEnd={() => setTouched(false)} onTouchCancel={() => setTouched(false)} style={{ paddingTop: 16 }}>
          {items.map((item) =>
            built.includes(item.key) ? (
              <View
                key={item.key}
                accessibilityElementsHidden={item.key !== current}
                importantForAccessibility={item.key === current ? 'auto' : 'no-hide-descendants'}
                style={{ display: item.key === current ? 'flex' : 'none' }}
              >
                <Content style={textStyle(theme, 16)}>{item.children}</Content>
              </View>
            ) : null,
          )}
        </View>
      )}
    </View>
  )
}
