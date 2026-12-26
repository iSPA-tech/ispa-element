import { View } from 'react-native'
import { useIspaConfig } from '../config'
import { IIcon } from './icon'
import { icons } from './icons'
import { FocusRing } from './touch'

export interface CheckMarkProps {
  checked: boolean | 'mixed'
  disabled?: boolean
  /** Pressed or under a mouse. */
  active?: boolean
  focused?: boolean
  invalid?: boolean
  size?: number
}

/** The drawing of a checkbox: in a checkbox, in a tree and in a table with a selection. The semantics are the caller's. */
export function CheckMark({ checked, disabled, active, focused = false, invalid, size = 20 }: CheckMarkProps) {
  const { colors } = useIspaConfig().theme
  const filled = checked !== false
  const edge = invalid && !filled ? colors.danger : !disabled && (active || filled) ? colors.primary : colors.borderStrong
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: edge,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? (disabled ? colors.borderStrong : colors.primary) : disabled ? colors.surfaceSunken : colors.surface,
      }}
    >
      {filled && <IIcon icon={checked === 'mixed' ? icons.minus : icons.check} size={size - 4} color={disabled ? colors.surface : colors.onPrimary} />}
      <FocusRing visible={focused} radius={4} />
    </View>
  )
}
