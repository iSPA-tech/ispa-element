import { memo, type ReactNode, type Ref } from 'react'
import { View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Pill } from '../foundation/pill'
import type { IspaSize } from '../foundation/size'
import type { ViewRef } from '../foundation/touch'
import { textStyle, type IspaTheme } from '../theme/theme'

export type IBadgeVariant = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'none'

export interface IBadgeProps {
  ref?: Ref<ViewRef>
  children?: ReactNode
  /** `none` has no colours. An unknown name, which may come from data, is `default`. */
  variant?: IBadgeVariant | (string & {})
  /** `sm` (`xs`), `md` (`base`) or `lg`. */
  size?: IspaSize
  /** Leading dot in the text colour. */
  dot?: boolean
  /** End with a remove button. */
  dismissible?: boolean
  /** The remove button was pressed. The badge stays until the app takes it away. */
  onDismiss?: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

function lookOf({ colors: c }: IspaTheme, variant: string): readonly [fill: string, ink: string, edge: string] {
  switch (variant) {
    case 'secondary': return [c.surfaceSunken, c.ink, c.border]
    case 'primary': return [c.primarySoft, c.primaryInk, 'transparent']
    case 'success': return [c.successSoft, c.successInk, 'transparent']
    case 'warning': return [c.warningSoft, c.warningInk, 'transparent']
    case 'danger': return [c.dangerSoft, c.dangerInk, 'transparent']
    case 'info': return [c.infoSoft, c.infoInk, 'transparent']
    case 'none': return ['transparent', c.ink, 'transparent']
    default: return [c.surface, c.ink, c.borderStrong]
  }
}

const SIZES = { xs: [26, 13, 8], sm: [26, 13, 8], base: [28, 14, 12], md: [28, 14, 12], lg: [34, 16, 16] } as const

/**
 * Small pill label in a status colour, with an optional leading dot and an optional remove button.
 *
 * Contract: packages/contracts/components/badge.md
 */
export const IBadge = memo(function IBadge({ ref, children, variant = 'default', size = 'md', dot, dismissible, onDismiss, style, testID }: IBadgeProps) {
  const { theme, t } = useIspaConfig()
  const [fill, ink, edge] = lookOf(theme, variant)
  const [minHeight, fontSize, padding] = SIZES[size] ?? SIZES.md
  const side = size === 'lg' ? 8 : 6
  return (
    <Pill
      ref={ref}
      testID={testID}
      style={style}
      fill={fill}
      ink={ink}
      edge={edge}
      text={textStyle(theme, fontSize, { weight: '500', color: ink, height: 1.25 })}
      minHeight={minHeight}
      radius={999}
      padding={padding}
      leading={dot ? <View style={{ width: side, height: side, borderRadius: side / 2, backgroundColor: ink }} /> : undefined}
      closeLabel={dismissible ? t('ispa.badge.remove', 'Remove') : undefined}
      onClose={onDismiss}
    >
      {children}
    </Pill>
  )
})
