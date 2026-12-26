import { useContext } from 'react'
import { Text, View } from 'react-native'
import { useIspaConfig } from '../config'
import { textStyle } from '../theme/theme'
import { FieldContext } from './field'
import { IIcon } from './icon'
import { icons } from './icons'
import type { IspaStatus } from './size'
import { FocusRing, Touch } from './touch'

/**
 * What a form item tells a group of choices. The group does not claim the label: it is no element of its own for a screen reader, so the
 * label of the item has to stay readable.
 */
export function useGroupField(own: { label?: string; status?: IspaStatus }) {
  const item = useContext(FieldContext)
  return { label: own.label ?? item?.label, status: own.status ?? item?.status, message: item?.message }
}

export interface ChoicePillProps {
  role: 'checkbox' | 'radio'
  label: string
  count?: number
  checked: boolean
  disabled?: boolean
  /** The drawn height. */
  height: number
  hint?: string
  onPress: () => void
}

/** A choice drawn as a pill, filled and ticked when it is chosen. */
export function ChoicePill({ role, label, count, checked, disabled, height, hint, onPress }: ChoicePillProps) {
  const { theme } = useIspaConfig()
  const c = theme.colors
  const ink = checked ? c.onPrimary : c.ink
  return (
    <Touch
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityHint={hint}
      accessibilityState={{ checked, disabled: disabled || undefined }}
      style={{ maxWidth: '100%' }}
    >
      {({ active, focused }) => (
        <View
          style={{
            opacity: disabled ? 0.5 : 1,
            minHeight: height,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingHorizontal: height < 40 ? 12 : 15,
            paddingVertical: 5,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: checked || active ? c.primary : c.borderStrong,
            backgroundColor: checked ? c.primary : active ? c.surfaceHover : c.surface,
          }}
        >
          {checked && <IIcon icon={icons.check} size={16} color={ink} />}
          <Text style={[textStyle(theme, height < 40 ? 14 : 15, { color: ink, height: 1.3 }), { flexShrink: 1 }]}>{label}</Text>
          {count !== undefined && <Text style={textStyle(theme, 13, { color: checked ? ink : c.inkMuted, tabular: true })}>{`(${count})`}</Text>}
          <FocusRing visible={focused} radius={24} />
        </View>
      )}
    </Touch>
  )
}
