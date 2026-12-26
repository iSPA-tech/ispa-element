import { memo, type ReactNode, type Ref } from 'react'
import { Animated, I18nManager, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useField, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useAnimatedTo } from '../foundation/motion'
import { Ring } from '../foundation/ring'
import type { IspaStatus } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { textStyle, type IspaColors } from '../theme/theme'
import { base } from '../theme/tokens.g'

export type ISwitchColor = 'default' | 'secondary' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

export interface ISwitchProps {
  ref?: Ref<ViewRef>
  value?: boolean
  defaultValue?: boolean
  onChange?: (value: boolean, event: GestureResponderEvent) => void
  /** State text after the switch. With only `textOn`, it shows in both states. */
  textOn?: ReactNode
  textOff?: ReactNode
  /** Heading and help line before the switch. */
  title?: string
  desc?: string
  size?: 'small' | 'default' | 'big'
  disabled?: boolean
  /** A request is running: a ring shows on the knob and the switch cannot be toggled. */
  loading?: boolean
  /** Track tone when on and when off. */
  colorOn?: ISwitchColor
  colorOff?: ISwitchColor
  /** Check or cross on the knob. */
  showIcon?: boolean
  /** `right` lets the title block take the free space. */
  float?: 'left' | 'right'
  /** What a screen reader says, without a `title` or a form item. */
  label?: string
  status?: IspaStatus
  style?: StyleProp<ViewStyle>
  testID?: string
}

const trackColor = (c: IspaColors, tone: ISwitchColor) => (tone === 'default' ? c.borderStrong : tone === 'secondary' ? c.inkFaint : c[tone])
/** Width, height and knob. A small switch is a slim track that the knob overlaps. */
const SHAPES = { small: [40, 20, 20], default: [44, 24, 20], big: [48, 28, 24] } as const

/**
 * On/off control with a sliding knob, an optional state text, and an optional title and description before it. The whole row is one target.
 *
 * Contract: packages/contracts/components/switch.md
 */
export const ISwitch = memo(function ISwitch({
  ref, value, defaultValue = false, onChange, textOn, textOff, title, desc, size = 'default', disabled = false, loading = false, colorOn = 'success', colorOff = 'default',
  showIcon = false, float = 'left', label, status, style, testID,
}: ISwitchProps) {
  const { theme, t } = useIspaConfig()
  const c = theme.colors
  const field = useField({ label: title ?? label, status })
  const [on, setOn] = useValue(value, defaultValue)
  const state = on ? textOn : (textOff ?? textOn)
  const [width, height, knob] = SHAPES[size]
  const small = size === 'small'
  const travel = width - knob - (small ? 0 : 4)
  const progress = useAnimatedTo(on ? 1 : 0, { duration: 'base' })
  const hasText = Boolean(title || desc)
  const blocked = disabled || loading
  const name = [field.label, typeof state === 'string' ? state : undefined].filter(Boolean).join(', ')
  const track = { position: 'absolute', top: small ? 2 : 0, bottom: small ? 2 : 0, start: small ? 2 : 0, end: small ? 2 : 0, borderRadius: height / 2 } as const

  const heading = hasText && (
    <View style={float === 'right' ? { flex: 1 } : { flexShrink: 1 }}>
      {title ? <Content style={textStyle(theme, 16, { weight: '500' })}>{title}</Content> : null}
      {desc ? <Content style={textStyle(theme, 14, { color: 'inkMuted' })}>{desc}</Content> : null}
    </View>
  )
  return (
    <Touch
      ref={ref}
      testID={testID}
      onPress={(event) => {
        if (loading) return
        setOn(!on)
        onChange?.(!on, event)
      }}
      disabled={disabled}
      style={[{ alignSelf: hasText ? 'stretch' : 'flex-start', maxWidth: '100%' }, style]}
      accessibilityRole="switch"
      accessibilityLabel={name || undefined}
      accessibilityHint={[desc, field.message].filter(Boolean).join('. ') || undefined}
      accessibilityState={{ checked: on, disabled: blocked || undefined, busy: loading || undefined }}
      accessibilityValue={loading ? { text: t('ispa.spin.loading', 'Loading') } : undefined}
    >
      {({ focused }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: hasText ? 4 : 0 }}>
          {heading}
          <View style={{ width, height, flexShrink: 0, opacity: blocked ? 0.5 : 1 }}>
            <View style={[track, { backgroundColor: trackColor(c, colorOff) }]} />
            <Animated.View style={[track, { backgroundColor: trackColor(c, colorOn), opacity: progress }]} />
            <Animated.View
              style={{
                position: 'absolute',
                top: (height - knob) / 2,
                start: small ? 0 : 2,
                width: knob,
                height: knob,
                borderRadius: knob / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#ffffff',
                borderWidth: knob === 24 || knob === height ? 1 : 0,
                borderColor: c.border,
                boxShadow: '0 1px 3px #00000033',
                transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, I18nManager.isRTL ? -travel : travel] }) }],
              }}
            >
              {loading ? <Ring size={knob - 8} color={base[500]} /> : showIcon ? <IIcon icon={on ? icons.check : icons.close} size={knob - 8} color={base[600]} /> : null}
            </Animated.View>
            <FocusRing visible={focused} radius={height / 2} />
          </View>
          {state ? (
            <View style={{ flexShrink: 1 }}>
              <Content style={textStyle(theme, 15, { weight: '500', color: on ? 'ink' : 'inkMuted' })}>{state}</Content>
            </View>
          ) : null}
        </View>
      )}
    </Touch>
  )
})
