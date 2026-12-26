import { memo, useState, type ReactNode, type Ref } from 'react'
import { ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useGroupField } from '../foundation/choice'
import { FieldContext, useField, useValue } from '../foundation/field'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IRadioProps {
  ref?: Ref<ViewRef>
  checked?: boolean
  defaultChecked?: boolean
  /** A press chooses the radio; it cannot be pressed off. */
  onChange?: (checked: boolean) => void
  /** The text beside the dot. */
  children?: ReactNode
  /** What a screen reader says, for a radio without a text. */
  label?: string
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

function Dot({ checked, disabled, active, focused = false }: { checked: boolean; disabled?: boolean; active?: boolean; focused?: boolean }) {
  const { colors } = useIspaConfig().theme
  return (
    <View
      style={{
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: disabled ? colors.surfaceSunken : colors.surface,
        borderWidth: checked ? 6 : 1,
        borderColor: !disabled && (checked || active) ? colors.primary : colors.borderStrong,
      }}
    >
      {/* The ring is placed from inside the edge of the dot. */}
      <FocusRing visible={focused} radius={10} gap={checked ? 8 : 3} />
    </View>
  )
}

/**
 * One choice of several, drawn as a dot with a text.
 *
 * Contract: packages/contracts/components/radio.md
 */
export const IRadio = memo(function IRadio({ ref, checked, defaultChecked = false, onChange, children, label, disabled = false, style, testID }: IRadioProps) {
  const { theme } = useIspaConfig()
  const field = useField({ label })
  const [on, setOn] = useValue(checked, defaultChecked, onChange)
  const hasText = children !== undefined && children !== null && children !== false
  return (
    <Touch
      ref={ref}
      testID={testID}
      onPress={() => !on && setOn(true)}
      disabled={disabled}
      style={[{ alignSelf: 'flex-start', maxWidth: '100%' }, style]}
      accessibilityRole="radio"
      accessibilityLabel={label ?? (hasText ? undefined : field.label)}
      accessibilityHint={field.message}
      accessibilityState={{ checked: on, disabled: disabled || undefined }}
    >
      {({ active, focused }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: hasText ? 'flex-start' : 'center', gap: 10 }}>
          <Dot checked={on} disabled={disabled} active={active} focused={focused} />
          {hasText && (
            <View style={{ flexShrink: 1, paddingVertical: 8 }}>
              <Content style={textStyle(theme, 16, { color: disabled ? 'inkFaint' : 'ink' })}>{children}</Content>
            </View>
          )}
        </View>
      )}
    </Touch>
  )
})

export interface IRadioOption<V extends string | number = string | number> {
  value: V
  label?: string
  disabled?: boolean
  /** Cards only: a second line, and a short text at the end. */
  description?: string
  extra?: string
}

export interface IRadioGroupProps<V extends string | number = string> {
  ref?: Ref<ViewRef>
  options: Array<IRadioOption<V>>
  value?: V | null
  defaultValue?: V
  onChange?: (value: V) => void
  disabled?: boolean
  /** Dots beside or under each other. */
  layout?: 'row' | 'column'
  /** Dots, joined button segments or cards. */
  look?: 'default' | 'button' | 'card'
  /** How a chosen button segment looks: a coloured edge and text, or filled. */
  buttonStyle?: 'outline' | 'solid'
  /** The height of button segments. */
  size?: IspaSize
  /** Cards: columns where the group is at least 640 wide. */
  cols?: number
  /** The name of the group. */
  label?: string
  status?: IspaStatus
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Radios, button segments or cards that hold the one chosen value.
 *
 * Contract: packages/contracts/components/radio-group.md
 */
export function IRadioGroup<V extends string | number = string>({
  ref, options, value, defaultValue, onChange, disabled = false, layout = 'row', look = 'default', buttonStyle = 'outline', size = 'base', cols = 1, label, status, style, testID,
}: IRadioGroupProps<V>) {
  const { theme } = useIspaConfig()
  const c = theme.colors
  const group = useGroupField({ label, status })
  const [chosen, setChosen] = useValue<V | null>(value, defaultValue ?? null, (next) => next !== null && onChange?.(next))
  const [width, setWidth] = useState(0)
  const columns = width >= 640 ? Math.max(1, cols) : 1
  const choose = (own: V) => own !== chosen && setChosen(own)
  const solid = buttonStyle === 'solid'

  const card = (option: IRadioOption<V>, off: boolean) => {
    const checked = option.value === chosen
    const ink = off ? 'inkFaint' : 'ink'
    return (
      <Touch
        key={option.value}
        onPress={() => choose(option.value)}
        disabled={off}
        accessibilityRole="radio"
        accessibilityHint={group.message}
        accessibilityState={{ checked, disabled: off || undefined }}
        style={{ width: columns > 1 ? (width - 12 * (columns - 1)) / columns : '100%' }}
      >
        {({ active, focused }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 12,
              padding: checked ? 15 : 16,
              borderRadius: theme.cardRadius,
              borderWidth: checked ? 2 : 1,
              borderColor: !off && (checked || active) ? c.primary : group.status === 'error' ? c.danger : c.borderStrong,
              backgroundColor: off ? c.surfaceSunken : c.surface,
            }}
          >
            <View style={{ paddingTop: 1 }}>
              <Dot checked={checked} disabled={off} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={textStyle(theme, 16, { weight: '600', color: ink })}>{option.label ?? String(option.value)}</Text>
              {option.description ? <Text style={textStyle(theme, 14, { color: off ? 'inkFaint' : 'inkMuted' })}>{option.description}</Text> : null}
            </View>
            {option.extra ? <Text style={[textStyle(theme, 15, { weight: '600', color: ink }), { maxWidth: 96, textAlign: 'right' }]}>{option.extra}</Text> : null}
            <FocusRing visible={focused} radius={theme.cardRadius} />
          </View>
        )}
      </Touch>
    )
  }

  const segment = (option: IRadioOption<V>, off: boolean, index: number) => {
    const checked = option.value === chosen
    const corners = {
      borderTopStartRadius: index === 0 ? theme.radius : 0,
      borderBottomStartRadius: index === 0 ? theme.radius : 0,
      borderTopEndRadius: index === options.length - 1 ? theme.radius : 0,
      borderBottomEndRadius: index === options.length - 1 ? theme.radius : 0,
    }
    const fill = checked && solid ? (off ? c.borderStrong : c.primary) : off ? c.surfaceSunken : c.surface
    const ink = off ? (checked && solid ? c.ink : c.inkFaint) : checked ? (solid ? c.onPrimary : c.primaryInk) : c.ink
    const { height, padding, fontSize } = SIZES[size]
    return (
      <Touch
        key={option.value}
        onPress={() => choose(option.value)}
        disabled={off}
        accessibilityRole="radio"
        accessibilityHint={group.message}
        accessibilityState={{ checked, disabled: off || undefined }}
        // The edges of two segments lie on each other, the one of the chosen segment on top.
        style={{ marginStart: index === 0 ? 0 : -1, zIndex: checked ? 1 : 0 }}
      >
        {({ active, focused }) => (
          <View
            style={[
              corners,
              {
                minHeight: height,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: padding,
                paddingVertical: 4,
                borderWidth: 1,
                borderColor: checked && !off ? c.primary : group.status === 'error' ? c.danger : c.borderStrong,
                backgroundColor: active && !checked ? c.surfaceHover : fill,
              },
            ]}
          >
            <Text style={textStyle(theme, fontSize, { weight: '500', color: ink, height: 1.25 })}>{option.label ?? String(option.value)}</Text>
            <FocusRing visible={focused} radius={theme.radius} gap={0} />
          </View>
        )}
      </Touch>
    )
  }

  const offOf = (option: IRadioOption<V>) => disabled || !!option.disabled
  return (
    <View
      ref={ref}
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={group.label}
      onLayout={look === 'card' ? (event) => setWidth(event.nativeEvent.layout.width) : undefined}
      style={[{ alignSelf: 'stretch' }, style]}
    >
      {/* The radios inside must not take the label of the form item again. */}
      <FieldContext.Provider value={null}>
        {look === 'button' ? (
          // One row that scrolls sideways when it does not fit.
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'stretch' }}>
            {options.map((option, index) => segment(option, offOf(option), index))}
          </ScrollView>
        ) : look === 'card' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{options.map((option) => card(option, offOf(option)))}</View>
        ) : (
          <View style={{ flexDirection: layout, flexWrap: layout === 'row' ? 'wrap' : 'nowrap', columnGap: 20 }}>
            {options.map((option) => (
              <IRadio key={option.value} checked={option.value === chosen} disabled={offOf(option)} onChange={() => choose(option.value)}>
                {option.label ?? String(option.value)}
              </IRadio>
            ))}
          </View>
        )}
      </FieldContext.Provider>
    </View>
  )
}
