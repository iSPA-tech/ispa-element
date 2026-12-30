import type { Ref } from 'react'
import { ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { ChoicePill, useGroupField } from '../foundation/choice'
import { useValue } from '../foundation/field'
import type { IspaSize, IspaStatus } from '../foundation/size'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export type IChipValue = string | number
export interface IChipOption {
  value: IChipValue
  label: string
  count?: number
  disabled?: boolean
}

export interface IChipGroupProps {
  ref?: Ref<ViewRef>
  /** The chosen value, or the list of chosen values when `multiple`. */
  value?: IChipValue | IChipValue[] | null
  defaultValue?: IChipValue | IChipValue[] | null
  onChange?: (value: IChipValue | IChipValue[]) => void
  options?: IChipOption[]
  /** Several chips can be chosen, and the value is a list in the order of `options`. */
  multiple?: boolean
  /** The name of the group. */
  label: string
  /** Keep the label for screen readers only. */
  hideLabel?: boolean
  /** `xs` and `sm` are the small chips. */
  size?: IspaSize
  /** `false` keeps one row that scrolls sideways. */
  wrap?: boolean
  status?: IspaStatus
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Pills to pick one value, or several, such as a category filter.
 *
 * Contract: packages/contracts/components/chip-group.md
 */
export function IChipGroup({
  ref, value, defaultValue = null, onChange, options = [], multiple = false, label, hideLabel, size = 'base', wrap = true, status, disabled = false, style, testID,
}: IChipGroupProps) {
  const { theme } = useIspaConfig()
  const group = useGroupField({ label, status })
  const [own, setOwn] = useValue(value, defaultValue, (next) => next !== null && onChange?.(next))
  const chosen = Array.isArray(own) ? own : own === null ? [] : [own]
  const isChosen = (v: IChipValue) => chosen.some((c) => String(c) === String(v))

  const press = (option: IChipOption) => {
    // A value without a chip (its option is not loaded yet) stays, first in the list.
    const others = chosen.filter((v) => !options.some((o) => String(o.value) === String(v)))
    if (multiple) setOwn([...others, ...options.filter((o) => isChosen(o.value) !== (o === option)).map((o) => o.value)])
    else if (!isChosen(option.value)) setOwn(option.value)
  }
  const chips = options.map((option) => (
    <ChoicePill
      key={String(option.value)}
      role={multiple ? 'checkbox' : 'radio'}
      label={option.label}
      count={option.count}
      checked={isChosen(option.value)}
      disabled={disabled || option.disabled}
      height={size === 'xs' || size === 'sm' ? 36 : 44}
      hint={group.message}
      onPress={() => press(option)}
    />
  ))

  return (
    <View ref={ref} testID={testID} role={multiple ? 'group' : 'radiogroup'} aria-label={label} style={[{ alignSelf: 'stretch' }, style]}>
      {!hideLabel && (
        // The group reads its label itself.
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[textStyle(theme, 15, { weight: '500' }), { marginBottom: 4 }]}>
          {label}
        </Text>
      )}
      {wrap ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: size === 'xs' || size === 'sm' ? 0 : 4 }}>{chips}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {chips}
        </ScrollView>
      )}
    </View>
  )
}
