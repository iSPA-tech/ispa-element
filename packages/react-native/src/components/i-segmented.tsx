import { useEffect, useRef, useState, type Ref } from 'react'
import { Animated, I18nManager, ScrollView, Text, useWindowDimensions, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useGroupField } from '../foundation/choice'
import { useValue } from '../foundation/field'
import { useAnimatedTo } from '../foundation/motion'
import type { IspaSize, IspaStatus } from '../foundation/size'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface ISegmentedOption {
  label: string
  value: string | number
  disabled?: boolean
}

export interface ISegmentedProps {
  ref?: Ref<ViewRef>
  /** Compared as text; `onChange` gives the option's own value. A value that matches no option shows no thumb. */
  value?: string | number | null
  defaultValue?: string | number | null
  onChange?: (value: string | number) => void
  /** Two to five options. */
  options?: ISegmentedOption[]
  /** `xs` and `sm` are the small control, the others the medium one. */
  size?: IspaSize
  disabled?: boolean
  /** The name of the group. */
  label?: string
  status?: IspaStatus
  style?: StyleProp<ViewStyle>
  testID?: string
}

const EDGE = 4

/** The chosen option is a light surface that slides under its label. */
function Thumb({ index, width, margin }: { index: number; width: number; margin: number }) {
  const { theme } = useIspaConfig()
  const x = useAnimatedTo((I18nManager.isRTL ? -1 : 1) * index * width, { duration: 'base' })
  return (
    <Animated.View
      testID="ispa-thumb"
      style={{
        position: 'absolute',
        top: margin + 3,
        bottom: margin + 3,
        start: EDGE,
        width,
        borderRadius: theme.radius - 1,
        backgroundColor: theme.dark ? theme.colors.borderStrong : theme.colors.surface,
        boxShadow: '0 1px 3px #0000001f',
        transform: [{ translateX: x }],
      }}
    />
  )
}

/**
 * A choice between a few options that are all visible, with a thumb that slides to the chosen one. The options are as wide as the widest;
 * when they do not fit, the control scrolls sideways.
 *
 * Contract: packages/contracts/components/segmented.md
 */
export function ISegmented({ ref, value, defaultValue = null, onChange, options = [], size = 'base', disabled = false, label, status, style, testID }: ISegmentedProps) {
  const { theme } = useIspaConfig()
  const c = theme.colors
  const group = useGroupField({ label, status })
  const [own, setOwn] = useValue(value, defaultValue, (next) => next !== null && onChange?.(next))
  const chosen = own === null ? -1 : options.findIndex((o) => String(o.value) === String(own))
  const small = size === 'xs' || size === 'sm'
  const margin = small ? 6 : 0
  // The widths of the labels, kept for one text size: another one is measured anew.
  const { fontScale } = useWindowDimensions()
  const [measured, setMeasured] = useState({ fontScale, texts: {} as Record<string, number> })
  const texts = measured.fontScale === fontScale ? measured.texts : {}
  const widest = Math.max(0, ...options.map((o) => texts[o.label] ?? 0))
  // Two pixels to spare: an engine may round the measured width down, which would cut the label.
  const width = widest ? Math.max(theme.tapTarget, Math.ceil(widest) + 30) : 0

  const scroll = useRef<ScrollViewInstance>(null)
  const room = useRef(0)
  useEffect(() => {
    if (chosen >= 0 && width) scroll.current?.scrollTo({ x: Math.max(0, EDGE + chosen * width - (room.current - width) / 2) })
  }, [chosen, width])

  return (
    <View
      ref={ref}
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={group.label}
      onLayout={(event) => (room.current = event.nativeEvent.layout.width)}
      style={[{ alignSelf: 'flex-start', maxWidth: '100%' }, style]}
    >
      <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: EDGE }}>
          <View
            style={{
              position: 'absolute',
              top: margin,
              bottom: margin,
              start: 0,
              end: 0,
              borderRadius: theme.radius + 2,
              borderWidth: 1,
              borderColor: group.status === 'error' ? c.danger : c.border,
              backgroundColor: c.surfaceSunken,
            }}
          />
          {chosen >= 0 && width > 0 && <Thumb index={chosen} width={width} margin={margin} />}
          {options.map((option, index) => {
            const off = disabled || !!option.disabled
            return (
              <Touch
                key={option.value}
                onPress={() => index !== chosen && setOwn(option.value)}
                disabled={off}
                accessibilityRole="radio"
                accessibilityHint={group.message}
                accessibilityState={{ checked: index === chosen, disabled: off || undefined }}
                style={width ? { width } : undefined}
              >
                {({ focused }) => (
                  <View style={{ minHeight: theme.tapTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8 }}>
                    <Text
                      numberOfLines={1}
                      onLayout={(event) => {
                        const own = event.nativeEvent.layout.width
                        setMeasured((last) => {
                          const all = last.fontScale === fontScale ? last.texts : {}
                          return all[option.label] === own ? last : { fontScale, texts: { ...all, [option.label]: own } }
                        })
                      }}
                      style={textStyle(theme, small ? 13 : 15, { weight: '500', color: off ? 'inkFaint' : index === chosen ? 'ink' : 'inkMuted' })}
                    >
                      {option.label}
                    </Text>
                    <FocusRing visible={focused} radius={theme.radius} gap={-4} />
                  </View>
                )}
              </Touch>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}
