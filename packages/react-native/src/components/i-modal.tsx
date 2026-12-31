import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldContext } from '../foundation/field'
import { icons } from '../foundation/icons'
import { useInsets } from '../foundation/insets'
import { Panel } from '../foundation/panel'
import { Content } from '../foundation/text'
import { IconButton } from '../foundation/touch'
import { floating, textStyle } from '../theme/theme'
import { IButton } from './i-button'

export interface IModalProps {
  open: boolean
  /** The person asked to close: Cancel, the close button, the back button or a press on the dark area. The app decides whether to close. */
  onClose?: () => void
  /** The same request, under the name of the button. */
  onCancel?: () => void
  /** OK was pressed. While a returned promise runs, the button is busy and a request to close is ignored. Closing is the app's work. */
  onOk?: () => void | Promise<unknown>
  /** The modal has opened or closed. */
  onAfterOpenChange?: (open: boolean) => void
  title?: ReactNode
  /** `null` leaves the footer out; content replaces the two buttons. */
  footer?: ReactNode
  okText?: ReactNode
  cancelText?: ReactNode
  /** The widest it gets. */
  width?: number
  /** Shows the close button. */
  closable?: boolean
  /** A press on the dark area asks to close. */
  maskClosable?: boolean
  children?: ReactNode
  /** Of the card. */
  style?: StyleProp<ViewStyle>
}

/**
 * Dialog in the middle of the screen with a title, a body and OK and Cancel buttons.
 *
 * Contract: packages/contracts/components/modal.md
 */
export function IModal(props: IModalProps) {
  const { open, onClose, onCancel, onOk, onAfterOpenChange, title } = props
  const { theme } = useIspaConfig()
  // The work of OK that runs, so that an answer that comes late does not end the wait of a later one.
  const work = useRef<unknown>(null)
  const [busy, setBusy] = useState(false)
  if (!open && busy) setBusy(false)
  useEffect(() => {
    if (open) return () => void (work.current = null)
  }, [open])
  const cancel = () => {
    if (work.current) return
    onCancel?.()
    onClose?.()
  }
  const ok = () => {
    if (work.current || !open) return
    const result = onOk?.()
    if (typeof result?.then !== 'function') return
    work.current = result
    setBusy(true)
    const done = () => {
      if (work.current !== result) return
      work.current = null
      setBusy(false)
    }
    result.then(done, done)
  }
  const opened = useRef(false)
  const changed = useRef(onAfterOpenChange)
  useEffect(() => void (changed.current = onAfterOpenChange))
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      opened.current = true
      changed.current?.(true)
    }, theme.motion.base)
    return () => clearTimeout(timer)
  }, [open, theme])
  const closed = () => {
    if (opened.current) changed.current?.(false)
    opened.current = false
  }
  return (
    <Panel open={open} side="center" onClose={cancel} onClosed={closed} label={typeof title === 'string' ? title : undefined}>
      <FieldContext.Provider value={null}>
        <Card {...props} busy={busy} ok={ok} cancel={cancel} />
      </FieldContext.Provider>
    </Panel>
  )
}

function Card({ busy, ok, title, footer, okText, cancelText, width = 520, closable = true, maskClosable = true, children, style, cancel }: IModalProps & { busy: boolean; ok: () => void; cancel: () => void }) {
  const { theme, t } = useIspaConfig()
  const insets = useInsets()
  const screen = useWindowDimensions()
  const [room, setRoom] = useState(screen.height)

  const header = (title || closable) && (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: 20, paddingEnd: closable ? 8 : 20, paddingTop: closable ? 8 : 20 }}>
      <View style={{ flex: 1 }}>
        <Content accessibilityRole="header" style={textStyle(theme, 18, { weight: '600' })}>
          {title}
        </Content>
      </View>
      {closable && <IconButton icon={icons.close} label={t('ispa.modal.close', 'Close')} disabled={busy} onPress={cancel} />}
    </View>
  )
  const body = (
    <View style={{ paddingHorizontal: 20, paddingTop: header ? 8 : 20 }}>
      <Content style={textStyle(theme, 15)}>{children}</Content>
    </View>
  )
  const none = footer === null || footer === false
  const end = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: 8, rowGap: 4, padding: 20, paddingTop: none ? 0 : 16 }}>
      {none
        ? null
        : (footer ?? (
            <>
              <IButton disabled={busy} onPress={cancel}>{cancelText ?? t('ispa.modal.cancel', 'Cancel')}</IButton>
              <IButton variant="primary" loading={busy} onPress={ok}>
                {okText ?? t('ispa.modal.ok', 'OK')}
              </IButton>
            </>
          ))}
    </View>
  )
  return (
    // The whole screen, so that the app decides what a press beside the card does.
    <View
      onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
      style={{
        width: screen.width,
        height: screen.height,
        flexShrink: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 16,
        paddingStart: 16,
        paddingEnd: 16,
      }}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={maskClosable ? cancel : undefined}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID="ispa-modal-mask"
      />
      <View
        style={[
          floating(theme),
          {
            width: '100%',
            maxWidth: width,
            maxHeight: '100%',
            flexShrink: 1,
            backgroundColor: theme.colors.surface,
            borderRadius: theme.cardRadius,
            borderWidth: 1,
            borderColor: theme.colors.border,
          },
          style,
        ]}
      >
        {/* With little room, as over a keyboard, the title and the buttons scroll with the body. */}
        {room < 400 ? (
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
            {header}
            {body}
            {end}
          </ScrollView>
        ) : (
          <>
            {header}
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
              {body}
            </ScrollView>
            {end}
          </>
        )}
      </View>
    </View>
  )
}
