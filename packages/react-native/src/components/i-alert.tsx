import { Children, useEffect, useState, type ReactNode, type Ref } from 'react'
import { Animated, StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useAnnounce } from '../foundation/announce'
import { IconContext, IIcon } from '../foundation/icon'
import { icons, statusIcon } from '../foundation/icons'
import { curveOf } from '../foundation/motion'
import { Content } from '../foundation/text'
import { IconButton, type ViewRef } from '../foundation/touch'
import { textStyle, type IspaTheme } from '../theme/theme'

export type IAlertVariant = 'default' | 'info' | 'success' | 'warning' | 'danger' | 'error' | 'none'

export interface IAlertProps {
  ref?: Ref<ViewRef>
  /** `error` is the same as `danger`; `none` has no fill. An unknown name, which may come from data, is `default`. */
  variant?: IAlertVariant | (string & {})
  /** A heading. It makes the box and the icon larger. */
  title?: ReactNode
  /** The message. */
  children?: ReactNode
  /** A bar in the colour of the variant at the start. */
  accent?: boolean
  /** False leaves the icon out. */
  showIcon?: boolean
  /** At the end, such as a small button. It goes under the message when there is no room beside it. */
  action?: ReactNode
  /** End with a button that takes the alert away. */
  dismissible?: boolean
  /** Shown or not. Left out, the alert hides by itself when it is dismissed. */
  open?: boolean
  onDismiss?: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

function lookOf({ colors: c }: IspaTheme, variant: string) {
  switch (variant === 'error' ? 'danger' : variant) {
    case 'info': return { tone: 'info', fill: c.infoSoft, ink: c.infoInk, bar: c.info }
    case 'success': return { tone: 'success', fill: c.successSoft, ink: c.successInk, bar: c.success }
    case 'warning': return { tone: 'warning', fill: c.warningSoft, ink: c.warningInk, bar: c.warning }
    case 'danger': return { tone: 'danger', fill: c.dangerSoft, ink: c.dangerInk, bar: c.danger }
    case 'none': return { tone: 'default', fill: 'transparent', ink: c.ink, bar: c.borderStrong }
    default: return { tone: 'default', fill: c.surfaceSunken, ink: c.ink, bar: c.borderStrong, edge: c.border }
  }
}

const spokenOf = (node: ReactNode) => Children.toArray(node).filter((child) => typeof child === 'string' || typeof child === 'number').join('')

/**
 * Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
 *
 * Contract: packages/contracts/components/alert.md
 */
export function IAlert({ ref, variant = 'default', title, children, accent, showIcon = true, action, dismissible, open, onDismiss, style, testID }: IAlertProps) {
  const { theme, t, reducedMotion } = useIspaConfig()
  const [dismissed, setDismissed] = useState(false)
  const shown = open ?? !dismissed
  // The alert folds open and shut: its height follows `progress` while it moves, and is its own at rest.
  const [progress] = useState(() => new Animated.Value(shown ? 1 : 0))
  const [rest, setRest] = useState(shown)
  const [height, setHeight] = useState(0)
  const moving = rest !== shown
  useEffect(() => {
    if (!moving) return
    const running = Animated.timing(progress, { toValue: shown ? 1 : 0, duration: reducedMotion ? 0 : theme.motion.base, easing: curveOf(theme.motion, 'standardCurve'), useNativeDriver: false })
    running.start(({ finished }) => finished && setRest(shown))
    return () => running.stop()
  }, [moving, shown, progress, reducedMotion, theme])

  const look = lookOf(theme, variant)
  // Announced at once only when the person must act.
  const urgent = look.tone === 'danger' || look.tone === 'warning'
  const words = [spokenOf(title), spokenOf(children)].filter(Boolean).join('. ')
  useAnnounce(shown && urgent ? words : undefined)
  if (!shown && !moving) return null

  const rich = Boolean(title)
  const side = rich ? 20 : 12
  const vertical = rich ? 16 : dismissible || action ? 0 : 10
  const text = textStyle(theme, 15, { color: look.ink, height: 1.45 })
  const plain = Children.toArray(children).every((child) => typeof child === 'string' || typeof child === 'number')

  return (
    <Animated.View
      style={[
        { alignSelf: 'stretch' },
        moving && { overflow: 'hidden', height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }), opacity: progress },
        style,
      ]}
    >
      <View
        ref={ref}
        testID={testID}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        style={{ flexShrink: 0, minHeight: 44, flexDirection: 'row', alignItems: rich ? 'flex-start' : 'center', overflow: 'hidden', borderRadius: theme.radius, backgroundColor: look.fill }}
      >
        {accent && <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: 4, backgroundColor: look.bar }} />}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: rich ? 'flex-start' : 'center', paddingStart: side + (accent ? 4 : 0), paddingEnd: dismissible ? 2 : side, paddingVertical: vertical }}>
          <IconContext.Provider value={{ size: rich ? 24 : 18, color: look.ink }}>
            {showIcon && (
              <View style={{ marginEnd: rich ? 12 : 8 }}>
                <IIcon icon={statusIcon(look.tone)} />
              </View>
            )}
          </IconContext.Provider>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
            <View
              accessible={plain && words !== ''}
              accessibilityRole={urgent ? 'alert' : undefined}
              accessibilityLiveRegion={urgent ? 'assertive' : 'polite'}
              style={{ flexShrink: 1, maxWidth: '100%', gap: 4, paddingVertical: !rich && vertical === 0 ? 10 : 0 }}
            >
              {rich && <Content style={textStyle(theme, 17, { weight: '500', color: look.ink })}>{title}</Content>}
              <Content style={text}>{children}</Content>
            </View>
            {action ? (
              <View style={{ maxWidth: '100%' }}>
                <Content style={text}>{action}</Content>
              </View>
            ) : null}
          </View>
        </View>
        {dismissible && (
          <IconButton
            icon={icons.close}
            label={t('ispa.alert.dismiss', 'Dismiss')}
            color={look.ink}
            onPress={(event) => {
              setDismissed(true)
              onDismiss?.(event)
            }}
          />
        )}
        {look.edge && <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', borderWidth: 1, borderColor: look.edge, borderRadius: theme.radius }]} />}
      </View>
    </Animated.View>
  )
}
