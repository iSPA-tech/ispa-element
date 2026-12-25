import { useState, type Ref } from 'react'
import { Text, TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldBox, useField, useValue } from '../foundation/field'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { countText } from '../intl'
import { textStyle } from '../theme/theme'
import type { InputRef } from './i-input'

/** The props of a `TextInput` go to it; `style` goes to the root. */
export interface ITextareaProps extends Omit<TextInputProps, 'ref' | 'onChange' | 'onChangeText' | 'value' | 'defaultValue' | 'style' | 'readOnly' | 'editable' | 'multiline' | 'rows'> {
  ref?: Ref<InputRef>
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** The height in lines of a field that does not grow. More text scrolls. */
  rows?: number
  /** Grow with the text: `true`, or bounds in rows. */
  autoSize?: boolean | { minRows?: number; maxRows?: number }
  showCount?: boolean
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  size?: IspaSize
  status?: IspaStatus
  disabled?: boolean
  readOnly?: boolean
  /** The return key of the keyboard, which also adds a line. */
  onPressEnter?: (value: string) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Multi-line text field that can grow with its text and show a character count. The ref is the native `TextInput`.
 *
 * Contract: packages/contracts/components/textarea.md
 */
export function ITextarea({
  ref, value, defaultValue = '', onChange, rows = 2, autoSize, showCount, label, size = 'base', status, disabled = false, readOnly = false, maxLength,
  onPressEnter, onKeyPress, onFocus, onBlur, style, ...rest
}: ITextareaProps) {
  const { theme } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const field = useField({ label, status })
  const [text, setText] = useValue(value, defaultValue, onChange)
  const [focused, setFocused] = useState(false)
  const type = textStyle(theme, SIZES[size].fontSize, { color: disabled ? 'inkFaint' : 'ink' })
  const heightOf = (lines: number) => Math.ceil(lines * type.lineHeight! * fontScale) + 24
  const bounds = typeof autoSize === 'object' ? autoSize : {}
  const least = heightOf(bounds.minRows ?? rows)
  const height = autoSize ? { minHeight: least, maxHeight: bounds.maxRows ? Math.max(least, heightOf(bounds.maxRows)) : undefined } : { height: least }

  return (
    <View style={[{ alignSelf: 'stretch' }, style]}>
      <FieldBox size={size} status={field.status} focused={focused} disabled={disabled} style={{ alignItems: 'flex-start' }}>
        <TextInput
          {...rest}
          ref={ref}
          multiline
          value={text}
          onChangeText={setText}
          maxLength={maxLength}
          editable={!disabled && !readOnly}
          placeholderTextColor={theme.colors.inkFaint}
          selectionColor={theme.colors.primary}
          cursorColor={theme.colors.primaryInk}
          onFocus={(event) => (setFocused(true), onFocus?.(event))}
          onBlur={(event) => (setFocused(false), onBlur?.(event))}
          onKeyPress={(event) => {
            onKeyPress?.(event)
            if (event.nativeEvent.key === 'Enter') onPressEnter?.(text)
          }}
          accessibilityLabel={field.label}
          accessibilityHint={field.message}
          accessibilityState={{ disabled: disabled || undefined }}
          style={[type, { flex: 1, minWidth: 0, padding: 0, paddingVertical: 12, textAlignVertical: 'top', outlineWidth: 0 }, height]}
        />
      </FieldBox>
      {showCount && (
        <Text style={[textStyle(theme, 12, { color: 'inkFaint', tabular: true }), { marginTop: 4, textAlign: 'right' }]}>
          {maxLength === undefined ? countText(text) : `${countText(text)} / ${maxLength}`}
        </Text>
      )}
    </View>
  )
}
