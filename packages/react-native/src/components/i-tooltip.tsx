import { useEffect, useRef, type ReactElement } from 'react'
import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Anchored, type IspaPlacement } from '../foundation/anchored'
import { useValue } from '../foundation/field'
import type { ViewRef } from '../foundation/touch'
import { Trigger } from '../foundation/trigger'
import { floating, textStyle } from '../theme/theme'

/** How long a tooltip stays. */
const SHOWN_MS = 3000

export interface ITooltipProps {
  /** The element the hint stands beside: a control with `onLongPress`, such as an `IButton`. Its press stays its own. */
  children?: ReactElement
  /** The hint. Empty, there is no tooltip. A screen reader reads it with the element. */
  title?: string
  placement?: IspaPlacement
  /** Open or not. Left out, the tooltip opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Of the hint. */
  style?: StyleProp<ViewStyle>
}

/**
 * Short hint that appears beside an element on a long press and leaves by itself.
 *
 * Contract: packages/contracts/components/tooltip.md
 */
export function ITooltip({ children, title, placement = 'top', open, onOpenChange, style }: ITooltipProps) {
  const { theme } = useIspaConfig()
  const anchor = useRef<ViewRef>(null)
  const [wanted, setOpen] = useValue(open, false, onOpenChange)
  const shown = wanted && Boolean(title)
  const close = useRef(() => {})
  useEffect(() => void (close.current = () => setOpen(false)))
  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => close.current(), SHOWN_MS)
    return () => clearTimeout(timer)
  }, [shown])
  return (
    <>
      <Trigger ref={anchor} hint={title} onLongPress={title ? () => setOpen(true) : undefined}>
        {children}
      </Trigger>
      <Anchored open={shown} onClose={() => setOpen(false)} anchor={anchor} placement={placement} gap={6}>
        {/* The element carries the text, so the drawing of it says nothing. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[floating(theme), { maxWidth: 320, backgroundColor: theme.colors.ink, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 }, style]}
        >
          <Text style={textStyle(theme, 13, { weight: '500', color: 'surface' })}>{title}</Text>
        </View>
      </Anchored>
    </>
  )
}
