import { memo, type ReactNode, type Ref } from 'react'
import { Animated, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IIcon, IconContext } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useAnimatedTo } from '../foundation/motion'
import { Ring } from '../foundation/ring'
import { SIZES, type IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { fade, mix, over } from '../theme/color'
import { textStyle, type IspaTheme } from '../theme/theme'

export type IButtonVariant = 'default' | 'primary' | 'ghost' | 'success' | 'warning' | 'danger' | 'info' | 'link' | 'text' | 'dashed'

export interface IButtonProps {
  ref?: Ref<ViewRef>
  /** The label. Leave it out for an icon alone, with an `accessibilityLabel`. */
  children?: ReactNode
  variant?: IButtonVariant
  size?: IspaSize
  /** `flat` and `circle` are for an icon alone. */
  shape?: 'default' | 'flat' | 'circle'
  /** Busy: it ignores presses, and a spinner takes the place of the icon. */
  loading?: boolean
  /** The action is finished: a check takes the place of the icon and the button turns to the success colours. */
  done?: boolean
  disabled?: boolean
  /** As wide as its parent, also in a row. */
  block?: boolean
  /** A destructive action, red in the style of the variant. */
  danger?: boolean
  /** Before the label. */
  icon?: ReactNode
  /** After the label. */
  trailing?: ReactNode
  onPress?: (event: GestureResponderEvent) => void
  onLongPress?: (event: GestureResponderEvent) => void
  accessibilityLabel?: string
  accessibilityHint?: string
  /** Pressed or not, for a button that switches something. */
  selected?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

interface Look {
  fill: string
  /** Under a finger. */
  active: string
  ink: string
  edge?: string
}
const NONE = 'transparent'

function lookOf({ colors: c, dark }: IspaTheme, variant: IButtonVariant, danger: boolean, done: boolean): Look {
  const quiet = variant === 'ghost' || variant === 'text' || variant === 'link'
  if (done) {
    if (variant === 'primary') return { fill: c.success, active: c.success, ink: '#ffffff' }
    if (variant === 'default' || variant === 'dashed') return { fill: c.surface, active: c.successSoft, ink: c.successInk, edge: c.success }
    return { fill: quiet ? NONE : c.successSoft, active: c.successSoft, ink: c.successInk }
  }
  if (danger) {
    if (variant === 'primary') return { fill: c.danger, active: mix(c.danger, '#000000', 0.12), ink: '#ffffff' }
    if (variant === 'default' || variant === 'dashed') return { fill: c.surface, active: c.dangerSoft, ink: c.dangerInk, edge: c.danger }
    if (quiet) return { fill: NONE, active: c.dangerSoft, ink: c.dangerInk }
  }
  const soft = (fill: string, ink: string): Look => ({ fill, active: mix(over(fill, c.surface), ink, 0.1), ink })
  switch (variant) {
    case 'primary': return { fill: c.primary, active: c.primaryHover, ink: c.onPrimary }
    case 'ghost': return { fill: NONE, active: fade(c.ink, 0.08), ink: c.inkMuted }
    case 'text': return { fill: NONE, active: fade(c.ink, 0.08), ink: c.ink }
    case 'link': return { fill: NONE, active: fade(c.primaryInk, 0.08), ink: c.primaryInk }
    case 'dashed': return { fill: c.surface, active: c.surfaceHover, ink: c.ink, edge: c.borderStrong }
    case 'success': return soft(c.successSoft, c.successInk)
    case 'warning': return soft(c.warningSoft, c.warningInk)
    case 'danger': return soft(c.dangerSoft, c.dangerInk)
    case 'info': return soft(c.infoSoft, c.infoInk)
    default: return { fill: c.surface, active: dark ? c.surfaceHover : c.surfaceSunken, ink: c.ink, edge: c.borderStrong }
  }
}

/**
 * Action button with colour variants, five sizes, a loading and a done state.
 *
 * Contract: packages/contracts/components/button.md
 */
export const IButton = memo(function IButton({
  ref, children, variant = 'default', size = 'base', shape = 'default', loading = false, done = false, disabled = false, block, danger = false, icon, trailing,
  onPress, onLongPress, accessibilityLabel, accessibilityHint, selected, style, testID,
}: IButtonProps) {
  const { theme, t } = useIspaConfig()
  const look = lookOf(theme, variant, danger, done && !disabled)
  const { height, padding, gap, fontSize, icon: iconSize } = SIZES[size]
  const radius = shape === 'circle' ? height / 2 : theme.radius
  const opacity = useAnimatedTo(disabled || loading ? 0.4 : 1)
  const lead = loading ? <Ring size={iconSize} /> : done ? <IIcon icon={icons.check} /> : icon
  return (
    <Touch
      ref={ref}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled || loading}
      style={[block && { alignSelf: 'stretch' }, style]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || undefined, busy: loading || undefined, selected }}
      // The spinner and the check say nothing by themselves.
      accessibilityValue={loading ? { text: t('ispa.spin.loading', 'Loading') } : done ? { text: t('ispa.button.done', 'Done') } : undefined}
    >
      {({ active, focused }) => (
        <Animated.View
          style={{
            opacity,
            minHeight: height,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap,
            borderRadius: radius,
            borderWidth: 1,
            borderStyle: variant === 'dashed' ? 'dashed' : 'solid',
            borderColor: look.edge ?? NONE,
            backgroundColor: active ? look.active : look.fill,
            ...(shape === 'default' ? { paddingHorizontal: padding - 1, paddingVertical: 3 } : { width: height, alignSelf: 'center' }),
          }}
        >
          <IconContext.Provider value={{ size: iconSize, color: look.ink }}>
            {lead}
            <Content style={{ ...textStyle(theme, fontSize, { weight: '500', color: look.ink, height: 1.25 }), textAlign: 'center', flexShrink: 1 }}>{children}</Content>
            {trailing}
          </IconContext.Provider>
          <FocusRing visible={focused} radius={radius} />
        </Animated.View>
      )}
    </Touch>
  )
})
