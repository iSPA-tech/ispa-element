import { editOutcome } from '@ispa-tech/element-core/editable'
import { memo, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, AppState, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { announce } from '../foundation/announce'
import { caretColors, FieldBox, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { Ring } from '../foundation/ring'
import { FocusRing, IconButton, Touch, type ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import type { InputRef } from './i-input'

export interface IEditableTextProps {
  /** The text. A saved text stays shown until the app gives another one, which also ends an edit: what was typed belongs to the text before. Give another record another `key`. */
  value?: string
  defaultValue?: string
  /** The new text was taken: at once, or when `onSave` succeeded. */
  onChange?: (value: string) => void
  /** The name of the field: it names the field and, in "Edit {label}", the pencil. */
  label: string
  /** Shown, muted, while the text is empty. */
  placeholder?: string
  /** Longest text in the field; 0 means no limit. */
  maxLength?: number
  /** An empty text is refused with a message. Turn off to allow saving an empty text. */
  required?: boolean
  /** The text without the pencil. */
  readOnly?: boolean
  /** A message of the app, below the text. */
  error?: string
  /** A returned string, or a promise of one, is an error: the field stays open with it. So does a promise that fails. */
  onSave?: (value: string) => unknown
  onCancel?: () => void
  /** Of the text and of the field: a title, a name. */
  textStyle?: StyleProp<TextStyle>
  style?: StyleProp<ViewStyle>
  testID?: string
}

type Phase = 'display' | 'editing' | 'saving'

/**
 * Text that turns into a field when its pencil is pressed, and is saved with the key of the keyboard or the Save button.
 *
 * Contract: packages/contracts/components/editable-text.md
 */
export const IEditableText = memo(function IEditableText({
  value, defaultValue = '', onChange, label, placeholder = '', maxLength = 0, required = true, readOnly = false, error, onSave, onCancel, textStyle: given, style, testID,
}: IEditableTextProps) {
  const { theme, t } = useIspaConfig()
  const [source, accept] = useValue(value, defaultValue, onChange)
  // What was saved stays shown although the app still gives the old value.
  const [text, setText] = useState({ source, shown: source })
  const current = text.source === source ? text.shown : source
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState('')
  const [phaseState, setPhaseState] = useState<Phase>('display')
  // The text of the app and the text on the screen when the edit began. An app that shows the new text early, takes it back when the save failed, or
  // comes only now with what was saved before, still has the same record.
  const [origin, setOrigin] = useState([source])
  if (text.source !== source) {
    setText({ source, shown: source })
    if (phaseState !== 'display' && !origin.includes(source) && source !== draft.trim()) setPhaseState('display')
  }
  // Events that run one after another (the return key, then the blur of the field that goes) see the phase before the next render.
  const phase = useRef<Phase>('display')
  const setPhase = (next: Phase) => {
    phase.current = next
    setPhaseState(next)
  }
  if (readOnly && phaseState !== 'display') setPhaseState('display')
  // Ended by the app: a save that is under way, and a blur that still waits, have nothing to answer to.
  useEffect(() => {
    if (phaseState === 'display') phase.current = 'display'
  }, [phaseState])
  const shownPhase = readOnly ? 'display' : phaseState

  const input = useRef<InputRef>(null)
  const pencil = useRef<ViewRef>(null)
  const toPencil = useRef(false)
  // The blur waits a moment: where a press on Save or Cancel takes the focus from the field first, it must not save.
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  // The save that runs. An answer to an older one is dropped.
  const save = useRef<object>(undefined)
  useEffect(
    () => () => {
      clearTimeout(leaving.current)
      phase.current = 'display'
    },
    [],
  )
  useEffect(() => {
    if (phaseState !== 'display' || !toPencil.current) return
    toPencil.current = false
    if (pencil.current) AccessibilityInfo.sendAccessibilityEvent?.(pencil.current, 'focus')
  }, [phaseState])

  function say(next: string) {
    setMessage(next)
    announce(next)
  }
  function start() {
    held.current = false
    setDraft(current)
    setOrigin([source, current])
    setMessage('')
    setPhase('editing')
  }
  function close(focus: boolean) {
    clearTimeout(leaving.current)
    toPencil.current = focus
    setMessage('')
    setPhase('display')
  }
  function take(next: string, focus: boolean) {
    setText({ source: value === undefined ? next : source, shown: next })
    accept(next)
    close(focus)
  }
  function fail(next: string) {
    say(next)
    setPhase('editing')
    input.current?.focus()
  }
  function commit(fromBlur = false) {
    clearTimeout(leaving.current)
    if (phase.current !== 'editing' || readOnly) return
    const outcome = editOutcome(draft, current, required)
    if (outcome.kind === 'required') {
      say(t('ispa.editable-text.required', 'This field cannot be empty'))
      if (!fromBlur) input.current?.focus()
      return
    }
    if (outcome.kind === 'unchanged') return close(!fromBlur)
    const next = outcome.value
    const result = onSave?.(next)
    if (typeof (result as PromiseLike<unknown> | null | undefined)?.then !== 'function') {
      if (typeof result === 'string' && result) return fail(result)
      return take(next, !fromBlur)
    }
    setMessage('')
    setPhase('saving')
    const mine = {}
    save.current = mine
    AccessibilityInfo.announceForAccessibility(t('ispa.editable-text.saving', 'Saving…'))
    // Somebody who went elsewhere while it saved is not pulled back.
    const answer = (problem: unknown) => {
      if (phase.current !== 'saving' || save.current !== mine) return
      if (typeof problem === 'string' && problem) return fail(problem)
      take(next, !fromBlur)
    }
    ;(result as PromiseLike<unknown>).then(answer, () => answer(t('ispa.save-status.error', 'Could not save')))
  }
  function cancel() {
    if (phase.current !== 'editing') return
    close(true)
    onCancel?.()
  }

  const type = [textStyle(theme, 16), given]
  const shownMessage = (shownPhase === 'editing' && message) || error
  const saving = shownPhase === 'saving'
  const hold = {
    onPressIn: () => {
      held.current = true
      clearTimeout(leaving.current)
    },
    onPressOut: () => void (held.current = false),
  }
  const action = (name: string, filled: boolean, onPress: () => void) => {
    const inert = saving && !filled
    const busy = saving && filled
    const ink = filled ? theme.colors.onPrimary : inert ? theme.colors.inkFaint : theme.colors.inkMuted
    return (
      <Touch
        {...hold}
        onPress={onPress}
        disabled={saving}
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ disabled: inert || undefined, busy: busy || undefined }}
      >
        {({ active, focused }) => (
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.radius,
              backgroundColor: filled ? (active ? theme.colors.primaryHover : theme.colors.primary) : active ? theme.colors.surfaceSunken : 'transparent',
            }}
          >
            {busy ? <Ring size={18} color={ink} /> : <IIcon icon={filled ? icons.check : icons.close} size={18} color={ink} />}
            <FocusRing visible={focused} radius={theme.radius} />
          </View>
        )}
      </Touch>
    )
  }

  return (
    <View testID={testID} style={[{ alignSelf: 'stretch' }, style]} onAccessibilityEscape={shownPhase === 'editing' ? cancel : undefined}>
      {shownPhase === 'display' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[type, { flexShrink: 1 }, current === '' && { color: theme.colors.inkMuted }]}>{current || placeholder}</Text>
          {!readOnly && (
            <View ref={pencil} collapsable={false}>
              <IconButton icon={icons.pencil} label={t('ispa.editable-text.edit', 'Edit {label}', { label })} iconSize={18} size={40} onPress={start} />
            </View>
          )}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <FieldBox size="sm" status={shownMessage ? 'error' : undefined} focused disabled={saving} style={{ flex: 1, minWidth: 0, marginEnd: 4 }}>
            <TextInput
              ref={input}
              autoFocus
              selectTextOnFocus
              value={draft}
              onChangeText={setDraft}
              maxLength={maxLength > 0 ? maxLength : undefined}
              editable={!saving}
              placeholder={placeholder || undefined}
              placeholderTextColor={theme.colors.inkFaint}
              {...caretColors(theme)}
              returnKeyType="done"
              submitBehavior="submit"
              onSubmitEditing={() => commit()}
              onKeyPress={({ nativeEvent }) => nativeEvent.key === 'Escape' && cancel()}
              onFocus={() => clearTimeout(leaving.current)}
              onBlur={() => {
                // An app that goes to the background keeps the edit: the person went to copy a word.
                if (held.current || AppState.currentState === 'background' || AppState.currentState === 'inactive') return
                clearTimeout(leaving.current)
                leaving.current = setTimeout(() => commit(true), 100)
              }}
              accessibilityLabel={label}
              accessibilityHint={shownMessage || undefined}
              style={[type, { flex: 1, minWidth: 0, width: '100%', lineHeight: undefined, padding: 0, paddingVertical: 6, outlineWidth: 0 }]}
            />
          </FieldBox>
          {action(saving ? t('ispa.editable-text.saving', 'Saving…') : t('ispa.editable-text.save', 'Save'), true, () => commit())}
          {action(t('ispa.editable-text.cancel', 'Cancel'), false, cancel)}
        </View>
      )}
      {shownMessage && !saving ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[textStyle(theme, 13, { color: 'dangerInk' }), { marginTop: 4 }]}>
          {shownMessage}
        </Text>
      ) : null}
    </View>
  )
})
