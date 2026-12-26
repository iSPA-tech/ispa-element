import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform, StyleSheet, View, type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { fade } from '../theme/color'
import { textStyle, type IspaTheme } from '../theme/theme'
import { IconContext } from './icon'
import { icons } from './icons'
import { SIZES, type IspaSize, type IspaStatus } from './size'
import { Content } from './text'
import { IconButton, Touch } from './touch'

export interface FieldContextValue {
  label?: string
  /** The error or the help, and the extra line. */
  message?: string
  status?: IspaStatus
  required?: boolean
  /** A control says that it reads the label itself, so that a screen reader does not hear it twice. Returns the undo. */
  claim: () => () => void
}

/** What a form item tells the control inside it. `null` shields what is inside a component (the search field of a list) from the item around it. */
export const FieldContext = createContext<FieldContextValue | null>(null)

/** The colours of the caret and of the selected text of a `TextInput`. iOS fades the selection itself; Android paints the colour that it gets. */
export const caretColors = ({ colors }: IspaTheme) => ({
  selectionColor: Platform.OS === 'android' ? fade(colors.primaryInk, 0.28) : colors.primaryInk,
  cursorColor: colors.primaryInk,
  selectionHandleColor: colors.primaryInk,
})

/** The state and the semantics of a field: its own values first, then those of the form item around it. */
export function useField(own: { label?: string; status?: IspaStatus }) {
  const item = useContext(FieldContext)
  const claim = item?.label === undefined ? undefined : item.claim
  useEffect(() => claim?.(), [claim])
  const status = own.status ?? item?.status
  return { status, invalid: status === 'error', label: own.label ?? item?.label, message: item?.message, required: item?.required }
}

export const edgeColor = ({ colors }: IspaTheme, { status, focused, disabled }: { status?: IspaStatus; focused?: boolean; disabled?: boolean }) =>
  disabled ? colors.borderStrong : status === 'error' ? colors.danger : status === 'warning' ? colors.warning : focused ? colors.focus : colors.borderStrong

export interface FieldBoxProps {
  size?: IspaSize
  status?: IspaStatus
  focused?: boolean
  disabled?: boolean
  /** Something is attached at that side, which is square then. */
  joinedStart?: boolean
  joinedEnd?: boolean
  style?: StyleProp<ViewStyle>
  children?: ReactNode
}

/** The box of a field: fill, edge and corners. The edge says focus, error and warning. It lies over the content and moves nothing. */
export function FieldBox({ size = 'base', status, focused, disabled, joinedStart, joinedEnd, style, children }: FieldBoxProps) {
  const { theme } = useIspaConfig()
  const corners = {
    borderTopStartRadius: joinedStart ? 0 : theme.radius,
    borderBottomStartRadius: joinedStart ? 0 : theme.radius,
    borderTopEndRadius: joinedEnd ? 0 : theme.radius,
    borderBottomEndRadius: joinedEnd ? 0 : theme.radius,
  }
  return (
    <View
      style={[
        { minHeight: SIZES[size].height, flexDirection: 'row', alignItems: 'center', paddingHorizontal: SIZES[size].padding, backgroundColor: disabled ? theme.colors.surfaceSunken : theme.colors.surface },
        corners,
        style,
      ]}
    >
      {children}
      <View
        style={[
          StyleSheet.absoluteFill,
          corners,
          { pointerEvents: 'none', borderWidth: focused && !disabled ? 2 : 1, borderColor: edgeColor(theme, { status, focused, disabled }) },
        ]}
      />
    </View>
  )
}

export interface PickerFieldProps {
  onPress: () => void
  /** The chosen value, or the placeholder. */
  children: ReactNode
  /** The same for a screen reader, after the label. */
  value: string
  /** No value is chosen: the text is the placeholder, drawn faint. */
  empty?: boolean
  label?: string
  /** What it opens is open. */
  expanded?: boolean
  size?: IspaSize
  status?: IspaStatus
  disabled?: boolean
  suffix?: ReactNode
  /** Shows a clear button. */
  onClear?: () => void
  clearLabel?: string
  style?: StyleProp<ViewStyle>
}

/** A field that opens something (a list, a calendar): it looks like a text field and is pressed like a button. */
export function PickerField({ onPress, children, value, empty, label, expanded = false, size = 'base', status, disabled, suffix, onClear, clearLabel = 'Clear', style }: PickerFieldProps) {
  const { theme } = useIspaConfig()
  const field = useField({ label, status })
  const look = SIZES[size]
  const clears = onClear !== undefined && !disabled
  return (
    <View style={[{ alignSelf: 'stretch', justifyContent: 'center' }, style]}>
      <Touch
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={field.label}
        accessibilityValue={{ text: value }}
        accessibilityHint={field.message}
        accessibilityState={{ disabled, expanded } satisfies AccessibilityState}
      >
        {({ focused }) => (
          <FieldBox size={size} status={field.status} focused={expanded || focused} disabled={disabled}>
            <View style={{ flex: 1, paddingVertical: 4 }}>
              <Content numberOfLines={1} style={textStyle(theme, look.fontSize, { color: empty || disabled ? 'inkFaint' : 'ink' })}>
                {children}
              </Content>
            </View>
            {/* The place of the clear button, which lies over the field: a button in a button is no element of its own for a screen reader. */}
            {clears && <View style={{ width: theme.tapTarget - look.gap }} />}
            {suffix && (
              <View style={{ marginStart: look.gap }}>
                <IconContext.Provider value={{ size: look.icon, color: theme.colors.inkFaint }}>{suffix}</IconContext.Provider>
              </View>
            )}
          </FieldBox>
        )}
      </Touch>
      {clears && (
        <IconButton
          icon={icons.close}
          label={clearLabel}
          onPress={onClear}
          size={look.icon + 10}
          iconSize={look.icon - 2}
          color={theme.colors.inkFaint}
          style={{ position: 'absolute', end: suffix ? look.padding + look.icon : 0 }}
        />
      )}
    </View>
  )
}

/** The value of a control: the app's when it passes one, else kept here. */
export function useValue<T>(value: T | undefined, first: T, onChange?: (value: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = useState(first)
  // An app that clears its value stores undefined. What was chosen here before the app had a value must not come back then.
  const given = value !== undefined
  const [wasGiven, setWasGiven] = useState(given)
  if (wasGiven !== given) {
    setWasGiven(given)
    if (!given) setOwn(first)
  }
  return [
    value === undefined ? own : value,
    (next) => {
      if (value === undefined) setOwn(next)
      onChange?.(next)
    },
  ]
}
