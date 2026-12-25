import { useImperativeHandle, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldBox, useField, useValue } from '../foundation/field'
import { IconContext } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { Content } from '../foundation/text'
import { IconButton } from '../foundation/touch'
import { countText } from '../intl'
import { textStyle } from '../theme/theme'

/** What the ref of a field holds: the native `TextInput`. */
export type InputRef = ComponentRef<typeof TextInput>

/** The props of a `TextInput` go to it; `style` goes to the root. */
export interface IInputProps extends Omit<TextInputProps, 'ref' | 'onChange' | 'onChangeText' | 'value' | 'defaultValue' | 'style' | 'readOnly' | 'editable' | 'multiline' | 'secureTextEntry'> {
  ref?: Ref<InputRef>
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** `password` hides the text; `search` has a search button at the end and the search key on the keyboard. */
  type?: 'text' | 'password' | 'search'
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  size?: IspaSize
  status?: IspaStatus
  disabled?: boolean
  readOnly?: boolean
  /** Inside the field, before and after the text. */
  prefix?: ReactNode
  suffix?: ReactNode
  /** Attached outside the field. */
  addonBefore?: ReactNode
  addonAfter?: ReactNode
  /** A button that empties the field. */
  allowClear?: boolean
  showCount?: boolean
  /** With `type="password"`: false leaves the show and hide button out. */
  visibilityToggle?: boolean
  /** The search key, the search button or the clear button of a `type="search"` field. */
  onSearch?: (value: string) => void
  /** The return key of the keyboard. */
  onPressEnter?: (value: string) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Single-line text field with an optional clear button, character count, password toggle, search button, and something attached before or
 * after it. The ref is the native `TextInput`.
 *
 * Contract: packages/contracts/components/input.md
 */
export function IInput({
  ref, value, defaultValue = '', onChange, type = 'text', label, size = 'base', status, disabled = false, readOnly = false, prefix, suffix, addonBefore, addonAfter,
  allowClear, showCount, visibilityToggle = true, onSearch, onPressEnter, maxLength, onFocus, onBlur, onSubmitEditing, style, ...rest
}: IInputProps) {
  const { theme, t } = useIspaConfig()
  const field = useField({ label, status })
  const input = useRef<InputRef>(null)
  useImperativeHandle(ref, () => input.current!)
  const [text, setText] = useValue(value, defaultValue, onChange)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const search = type === 'search'
  const { height, padding, gap, fontSize, icon: iconSize } = SIZES[size]
  const clears = allowClear && text !== '' && !disabled && !readOnly
  const toggles = password && visibilityToggle
  const target = { width: Math.min(48, Math.max(40, height)), height }
  const muted = textStyle(theme, fontSize, { color: 'inkMuted' })

  const slot = (child: ReactNode, start?: boolean) => (
    <View style={start ? { marginEnd: gap } : { marginStart: gap }}>
      <IconContext.Provider value={{ size: iconSize, color: theme.colors.inkMuted }}>
        <Content style={muted}>{child}</Content>
      </IconContext.Provider>
    </View>
  )
  const box = (
    <FieldBox
      size={size}
      status={field.status}
      focused={focused}
      disabled={disabled}
      joinedStart={Boolean(addonBefore)}
      joinedEnd={Boolean(addonAfter) || search}
      style={[{ flex: addonBefore || addonAfter || search ? 1 : undefined }, (clears || toggles) && { paddingEnd: 0 }]}
    >
      {prefix ? slot(prefix, true) : null}
      <TextInput
        {...rest}
        ref={input}
        value={text}
        onChangeText={setText}
        maxLength={maxLength}
        editable={!disabled && !readOnly}
        secureTextEntry={password && !visible}
        autoCorrect={password ? false : rest.autoCorrect}
        autoCapitalize={password ? 'none' : rest.autoCapitalize}
        returnKeyType={search ? 'search' : rest.returnKeyType}
        placeholderTextColor={theme.colors.inkFaint}
        selectionColor={theme.colors.primary}
        cursorColor={theme.colors.primaryInk}
        onFocus={(event) => (setFocused(true), onFocus?.(event))}
        onBlur={(event) => (setFocused(false), onBlur?.(event))}
        onSubmitEditing={(event) => {
          onSubmitEditing?.(event)
          onPressEnter?.(text)
          if (search) onSearch?.(text)
        }}
        accessibilityLabel={field.label}
        accessibilityHint={field.message}
        accessibilityState={{ disabled: disabled || undefined }}
        style={[textStyle(theme, fontSize, { color: disabled ? 'inkFaint' : 'ink' }), { flex: 1, minWidth: 0, lineHeight: undefined, padding: 0, paddingVertical: 4, minHeight: height, outlineWidth: 0 }]}
      />
      {clears && (
        <IconButton
          icon={icons.close}
          label={t('ispa.input.clear', 'Clear')}
          size={28}
          iconSize={iconSize - 2}
          color={theme.colors.inkFaint}
          target={target}
          onPress={() => {
            setText('')
            if (search) onSearch?.('')
            input.current?.focus()
          }}
        />
      )}
      {showCount && (
        <Text style={[textStyle(theme, 12, { color: 'inkFaint', tabular: true }), { marginStart: gap, marginEnd: clears && !toggles ? padding : 0 }]}>
          {maxLength === undefined ? countText(text) : `${countText(text)} / ${maxLength}`}
        </Text>
      )}
      {suffix ? slot(suffix) : null}
      {toggles && (
        <IconButton
          icon={visible ? icons.eye : icons.eyeOff}
          label={t('ispa.input.show_password', 'Show password')}
          accessibilityState={{ checked: visible }}
          iconSize={iconSize}
          target={target}
          disabled={disabled}
          onPress={() => setVisible(!visible)}
        />
      )}
    </FieldBox>
  )

  const addon = (child: ReactNode, start: boolean) => (
    <View
      style={{
        minHeight: height,
        justifyContent: 'center',
        paddingHorizontal: padding,
        backgroundColor: theme.colors.surfaceSunken,
        borderWidth: 1,
        borderColor: theme.colors.borderStrong,
        ...(start
          ? { borderEndWidth: 0, borderTopStartRadius: theme.radius, borderBottomStartRadius: theme.radius }
          : { borderStartWidth: 0, borderTopEndRadius: theme.radius, borderBottomEndRadius: theme.radius }),
      }}
    >
      <IconContext.Provider value={{ size: iconSize, color: theme.colors.inkMuted }}>
        <Content style={muted}>{child}</Content>
      </IconContext.Provider>
    </View>
  )
  return (
    // As tall as a finger needs, also in the small sizes.
    <View style={[{ alignSelf: 'stretch', minHeight: theme.tapTarget, justifyContent: 'center' }, style]}>
      {addonBefore || addonAfter || search ? (
        <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
          {addonBefore ? addon(addonBefore, true) : null}
          {box}
          {addonAfter
            ? addon(addonAfter, false)
            : search && addon(<IconButton icon={icons.search} label={t('ispa.input.search', 'Search')} iconSize={iconSize} target={{ width: 48, height }} disabled={disabled} onPress={() => onSearch?.(text)} style={{ marginHorizontal: -padding }} />, false)}
        </View>
      ) : (
        box
      )}
    </View>
  )
}
