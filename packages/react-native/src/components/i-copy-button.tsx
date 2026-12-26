import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { announce } from '../foundation/announce'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import type { IspaSize } from '../foundation/size'
import { IButton, type IButtonVariant } from './i-button'

export interface ICopyButtonProps {
  /** The text to copy. An empty one is a failure, and the clipboard stays as it was. */
  value?: string
  /**
   * Writes the text to the clipboard of the app, because React Native has none of its own. With `expo-clipboard`:
   * `onCopy={async (text) => { await Clipboard.setStringAsync(text) }}`. A throw or a rejected promise shows the failed state.
   */
  onCopy: (text: string) => void | Promise<void>
  onError?: () => void
  variant?: IButtonVariant
  size?: IspaSize
  /** The visible text and the name for a screen reader. */
  label?: string
  copiedLabel?: string
  failedLabel?: string
  /** Milliseconds the copied state stays. */
  timeout?: number
  disabled?: boolean
  /** Takes the place of the visible label. */
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A button that copies a text to the clipboard, then says so for a moment with a check mark and a spoken confirmation.
 *
 * Contract: packages/contracts/components/copy-button.md
 */
export const ICopyButton = memo(function ICopyButton({ value = '', onCopy, onError, variant = 'default', size = 'sm', label, copiedLabel, failedLabel, timeout = 2000, disabled, children, style, testID }: ICopyButtonProps) {
  const { theme, t } = useIspaConfig()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])
  const labels = {
    idle: label || t('ispa.copy-button.copy', 'Copy'),
    copied: copiedLabel || t('ispa.copy-button.copied', 'Copied'),
    failed: failedLabel || t('ispa.copy-button.failed', 'Copy failed, select the text'),
  }

  const copy = async () => {
    let ok = value !== ''
    try {
      if (ok) await onCopy(value)
    } catch {
      ok = false
    }
    if (!mounted.current) return
    const next = ok ? 'copied' : 'failed'
    setState(next)
    announce(labels[next])
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), timeout)
    if (!ok) onError?.()
  }

  return (
    <View testID={testID} accessibilityLiveRegion={state === 'idle' ? 'none' : 'polite'} style={[{ alignSelf: 'flex-start', maxWidth: '100%' }, style]}>
      <IButton
        variant={variant}
        size={size}
        disabled={disabled}
        onPress={() => void copy()}
        accessibilityLabel={children ? labels[state] : undefined}
        icon={
          <IIcon
            icon={state === 'idle' ? icons.copy : state === 'copied' ? icons.check : icons.close}
            // On the primary fill a red cross could not be seen.
            color={state === 'failed' && variant !== 'primary' ? theme.colors.dangerInk : undefined}
          />
        }
      >
        {children ?? labels[state]}
      </IButton>
    </View>
  )
})
