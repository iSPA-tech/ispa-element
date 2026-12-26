import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldContext } from '../foundation/field'
import type { IspaStatus } from '../foundation/size'
import { textStyle } from '../theme/theme'

export interface IFormItemProps {
  label?: string
  /** Shows the star. It checks nothing. */
  required?: boolean
  /** The message under the control; it also marks the control. */
  error?: string
  /** A line under the control, replaced by `error`. */
  help?: string
  /** A grey line under that. */
  extra?: string
  /** `horizontal`: the label beside the control where the item is at least 480 wide. Narrower, it stays above. */
  layout?: 'vertical' | 'horizontal'
  labelWidth?: number
  status?: IspaStatus
  children?: ReactNode
  style?: StyleProp<ViewStyle>
}

/**
 * A label, its control, and the lines under it. The control inside takes its name, its description and its error state from here.
 *
 * Contract: packages/contracts/components/form-item.md
 */
export function IFormItem({ label, required, error, help, extra, layout = 'vertical', labelWidth = 160, status, children, style }: IFormItemProps) {
  const { theme } = useIspaConfig()
  const [claims, setClaims] = useState(0)
  const [width, setWidth] = useState(0)
  const claim = useCallback(() => {
    setClaims((n) => n + 1)
    return () => setClaims((n) => n - 1)
  }, [])
  const state = status ?? (error ? 'error' : undefined)
  const message = error || help
  const spoken = [message, extra].filter(Boolean).join('. ') || undefined
  const field = useMemo(() => ({ label: label || undefined, message: spoken, status: state, required, claim }), [label, spoken, state, required, claim])
  const beside = layout === 'horizontal' && width >= 480
  const ink = state === 'error' ? 'dangerInk' : state === 'warning' ? 'warningInk' : state === 'success' ? 'successInk' : 'inkMuted'
  return (
    <View onLayout={layout === 'horizontal' ? (event) => setWidth(event.nativeEvent.layout.width) : undefined} style={[{ alignSelf: 'stretch', flexDirection: beside ? 'row' : 'column' }, style]}>
      {label ? (
        <Text
          // The control reads the label itself.
          accessible={claims === 0}
          accessibilityElementsHidden={claims > 0}
          importantForAccessibility={claims > 0 ? 'no-hide-descendants' : 'auto'}
          style={[textStyle(theme, 15, { weight: '500' }), beside ? { width: labelWidth, paddingTop: 13, paddingEnd: 12 } : { paddingBottom: 6 }]}
        >
          {required && <Text style={{ color: theme.colors.dangerInk }}>{'* '}</Text>}
          {label}
        </Text>
      ) : null}
      <View style={beside ? { flex: 1 } : undefined}>
        <FieldContext.Provider value={field}>{children}</FieldContext.Provider>
        {message ? (
          <Text accessibilityLiveRegion={error ? 'polite' : 'none'} accessibilityRole={error ? 'alert' : undefined} style={[textStyle(theme, 13, { color: ink }), { marginTop: 4 }]}>
            {message}
          </Text>
        ) : null}
        {extra ? <Text style={[textStyle(theme, 13, { color: 'inkMuted' }), { marginTop: 4 }]}>{extra}</Text> : null}
      </View>
    </View>
  )
}
