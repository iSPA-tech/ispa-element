import { tagFill } from '@ispa-tech/element-core/tag-fill'
import { memo, useState, type ReactNode, type Ref } from 'react'
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Pill } from '../foundation/pill'
import type { ViewRef } from '../foundation/touch'
import { fade } from '../theme/color'
import { textStyle, type IspaTheme } from '../theme/theme'
import { tagTones } from '../theme/tokens.g'

export interface ITagProps {
  ref?: Ref<ViewRef>
  children?: ReactNode
  /** A state name, a palette name, an opaque hex or rgb colour (`#1e3a8a`), or `none` for no colours. Anything else is `default`. */
  color?: string
  /** End with a close button. */
  closable?: boolean
  bordered?: boolean
  icon?: ReactNode
  /** The tag hides itself unless this calls `preventDefault`. */
  onClose?: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

function lookOf({ colors: c, dark }: IspaTheme, color: string): readonly [fill: string, ink: string, edge: string] {
  switch (color) {
    case 'success': return [c.successSoft, c.successInk, fade(c.success, 0.25)]
    case 'processing': return [c.infoSoft, c.infoInk, fade(c.info, 0.25)]
    case 'warning': return [c.warningSoft, c.warningInk, fade(c.warning, 0.25)]
    case 'error': return [c.dangerSoft, c.dangerInk, fade(c.danger, 0.25)]
    case 'none': return ['transparent', c.ink, 'transparent']
  }
  if (Object.hasOwn(tagTones, color)) return tagTones[color]![dark ? 'dark' : 'light']
  const own = tagFill(color)
  return own ? [own.backgroundColor, own.color, own.borderColor] : [c.surfaceSunken, c.ink, c.border]
}

/**
 * Small label for a category or a state, in a preset or a custom colour, with an optional close button.
 *
 * Contract: packages/contracts/components/tag.md
 */
export const ITag = memo(function ITag({ ref, children, color = 'default', closable, bordered = true, icon, onClose, style, testID }: ITagProps) {
  const { theme, t } = useIspaConfig()
  const [visible, setVisible] = useState(true)
  if (!visible) return null
  const [fill, ink, edge] = lookOf(theme, color)
  return (
    <Pill
      ref={ref}
      testID={testID}
      style={style}
      fill={fill}
      ink={ink}
      edge={bordered ? edge : 'transparent'}
      text={textStyle(theme, 13, { color: ink, height: 1.25 })}
      minHeight={26}
      radius={4}
      padding={8}
      leading={icon}
      closeLabel={closable ? t('ispa.tag.close', 'Close') : undefined}
      onClose={(event) => {
        onClose?.(event)
        if (!event?.isDefaultPrevented?.()) setVisible(false)
      }}
    >
      {children}
    </Pill>
  )
})
