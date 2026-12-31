import { memo, useRef, type ReactNode, type Ref } from 'react'
import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { announce } from '../foundation/announce'
import { CheckMark } from '../foundation/check-mark'
import { ChoicePill, useGroupField } from '../foundation/choice'
import { FieldContext, useField, useValue } from '../foundation/field'
import type { IspaStatus } from '../foundation/size'
import { Content } from '../foundation/text'
import { Touch, type ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface ICheckboxProps {
  ref?: Ref<ViewRef>
  value?: boolean
  defaultValue?: boolean
  onChange?: (value: boolean) => void
  /** Some, not all, of what the box stands for is chosen: it shows a bar and is read as mixed. It is display only. */
  indeterminate?: boolean
  /** The text beside the box. */
  children?: ReactNode
  /** What a screen reader says, for a box without a text and without a form item. */
  label?: string
  status?: IspaStatus
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A box to tick. The box and its text are one target and one stop for a screen reader.
 *
 * Contract: packages/contracts/components/checkbox.md
 */
export const ICheckbox = memo(function ICheckbox({ ref, value, defaultValue = false, onChange, indeterminate = false, children, label, status, disabled = false, style, testID }: ICheckboxProps) {
  const { theme } = useIspaConfig()
  const field = useField({ label, status })
  const [checked, setChecked] = useValue(value, defaultValue, onChange)
  const hasText = children !== undefined && children !== null && children !== false
  return (
    <Touch
      ref={ref}
      testID={testID}
      onPress={() => setChecked(!checked)}
      disabled={disabled}
      style={[{ alignSelf: 'flex-start', maxWidth: '100%' }, style]}
      accessibilityRole="checkbox"
      // A form item names what is chosen, the text of the box names the box: both are said.
      accessibilityLabel={label ?? (hasText ? undefined : field.label)}
      accessibilityHint={field.message}
      accessibilityState={{ checked: indeterminate ? 'mixed' : checked, disabled: disabled || undefined }}
    >
      {({ active, focused }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: hasText ? 'flex-start' : 'center', gap: 10 }}>
          <CheckMark checked={indeterminate ? 'mixed' : checked} disabled={disabled} active={active} focused={focused} invalid={field.invalid} />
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

export interface ICheckboxOption<V extends string | number = string | number> {
  value: V
  label?: string
  disabled?: boolean
}

export interface ICheckboxGroupProps<V extends string | number = string> {
  ref?: Ref<ViewRef>
  options: Array<ICheckboxOption<V>>
  value?: V[]
  defaultValue?: V[]
  /** The chosen values, in the order they were chosen. */
  onChange?: (value: V[]) => void
  /** `chip` draws pills. */
  look?: 'default' | 'chip'
  /** The most boxes that can be chosen; 0 is no limit. */
  max?: number
  /** The name of the group. */
  label?: string
  status?: IspaStatus
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Boxes that hold the list of chosen values.
 *
 * Contract: packages/contracts/components/checkbox-group.md
 */
export function ICheckboxGroup<V extends string | number = string>({
  ref, options, value, defaultValue = [], onChange, look = 'default', max = 0, label, status, disabled = false, style, testID,
}: ICheckboxGroupProps<V>) {
  const { theme, t } = useIspaConfig()
  const group = useGroupField({ label, status })
  const [held, setChosen] = useValue(value, defaultValue, onChange)
  // An API can send null, although the type has no place for it.
  const chosen = held ?? []
  const full = max > 0 && chosen.length >= max
  const limit = t('ispa.checkbox-group.max', 'You can choose up to {max}', { max })
  // The limit is said when a press reaches it.
  const announced = useRef(full)

  const toggle = (own: V) => {
    const next = chosen.includes(own) ? chosen.filter((v) => v !== own) : [...chosen, own]
    const reached = max > 0 && next.length >= max
    if (reached && !announced.current) announce(limit)
    announced.current = reached
    setChosen(next)
  }

  return (
    <View ref={ref} testID={testID} role="group" aria-label={group.label} style={[{ alignSelf: 'stretch' }, style]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: look === 'chip' ? 8 : 20, rowGap: look === 'chip' ? 4 : 0 }}>
        {/* The boxes inside must not take the label of the form item again. */}
        <FieldContext.Provider value={null}>
          {options.map((option) => {
            const checked = chosen.includes(option.value)
            const off = disabled || option.disabled || (!checked && full)
            const text = option.label ?? String(option.value)
            return look === 'chip' ? (
              <ChoicePill key={option.value} role="checkbox" label={text} checked={checked} disabled={off} height={40} hint={group.message} onPress={() => toggle(option.value)} />
            ) : (
              <ICheckbox key={option.value} value={checked} disabled={off} status={group.status} onChange={() => toggle(option.value)}>
                {text}
              </ICheckbox>
            )
          })}
        </FieldContext.Provider>
      </View>
      {max > 0 && (
        // The line keeps its place, so nothing moves when it fills.
        <View
          accessibilityLiveRegion="polite"
          accessibilityElementsHidden={!full}
          importantForAccessibility={full ? 'auto' : 'no-hide-descendants'}
          style={{ opacity: full ? 1 : 0 }}
        >
          <Text style={textStyle(theme, 13, { color: 'inkMuted' })}>{limit}</Text>
        </View>
      )}
    </View>
  )
}
