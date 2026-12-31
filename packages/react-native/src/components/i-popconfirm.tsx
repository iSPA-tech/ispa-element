import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { statusIcon } from '../foundation/icons'
import { Panel, Sheet } from '../foundation/panel'
import { Content } from '../foundation/text'
import { Trigger } from '../foundation/trigger'
import { textStyle } from '../theme/theme'
import { IButton } from './i-button'

export interface IPopconfirmProps {
  /** The element that asks: a control with `onPress`, such as an `IButton`. */
  children?: ReactElement
  /** The question. */
  title?: ReactNode
  /** One more line under the question. */
  description?: ReactNode
  okText?: string
  cancelText?: string
  /** The action of OK destroys something: red. */
  danger?: boolean
  okDisabled?: boolean
  /** A press on the element opens nothing. */
  disabled?: boolean
  /** Open or not. Left out, the popconfirm opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** A promise keeps the panel open and OK busy until it settles. When it rejects, the panel stays open and OK can be pressed again. */
  onConfirm?: () => unknown
  /** The Cancel button. A press beside the panel or the back button only closes. */
  onCancel?: () => void
  /** Of the content of the panel. */
  style?: StyleProp<ViewStyle>
}

/**
 * Small confirmation in a sheet from the bottom, with a question and two wide buttons.
 *
 * Contract: packages/contracts/components/popconfirm.md
 */
export function IPopconfirm({
  children, title, description, okText, cancelText, danger = false, okDisabled = false, disabled = false, open, onOpenChange, onConfirm, onCancel, style,
}: IPopconfirmProps) {
  const { theme, t } = useIspaConfig()
  const [shown, setShown] = useValue(open, false, onOpenChange)
  const [busy, setBusy] = useState(false)
  const waiting = useRef(false)
  // Counts the closings, so that an answer that comes late does not close a later question.
  const turn = useRef(0)
  useEffect(() => {
    if (!shown) return
    return () => {
      turn.current++
      waiting.current = false
      setBusy(false)
    }
  }, [shown])

  const confirm = async () => {
    // While the panel moves out, the question has its answer.
    if (waiting.current || !shown) return
    const mine = turn.current
    try {
      const result = onConfirm?.()
      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        waiting.current = true
        setBusy(true)
        await result
      }
    } catch {
      // The app reports its own error. The question stays, so that the person can try again.
      if (turn.current !== mine) return
      waiting.current = false
      return setBusy(false)
    }
    if (turn.current !== mine) return
    waiting.current = false
    setBusy(false)
    setShown(false)
  }

  return (
    <>
      <Trigger expanded={shown} onPress={disabled ? undefined : () => setShown(true)}>
        {children}
      </Trigger>
      <Panel open={shown} onClose={() => setShown(false)} label={typeof title === 'string' ? title : undefined}>
        <Sheet
          footer={
            <View style={{ gap: 4 }}>
              <IButton block variant={danger ? 'danger' : 'primary'} loading={busy} disabled={okDisabled} onPress={() => void confirm()}>
                {okText || t('ispa.popconfirm.ok', 'OK')}
              </IButton>
              <IButton block disabled={busy} onPress={() => (onCancel?.(), setShown(false))}>
                {cancelText || t('ispa.popconfirm.cancel', 'Cancel')}
              </IButton>
            </View>
          }
        >
          <View style={[{ flexDirection: 'row', gap: 12 }, style]}>
            <IIcon icon={statusIcon('warning')} size={24} color={danger ? theme.colors.danger : theme.colors.warning} />
            <View style={{ flex: 1, gap: 4 }}>
              <Content accessibilityRole="header" style={textStyle(theme, 17, { weight: '600' })}>
                {title}
              </Content>
              <Content style={textStyle(theme, 15, { color: 'inkMuted' })}>{description}</Content>
            </View>
          </View>
        </Sheet>
      </Panel>
    </>
  )
}
