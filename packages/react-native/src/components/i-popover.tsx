import { useRef, type ReactElement, type ReactNode } from 'react'
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Anchored, type IspaPlacement } from '../foundation/anchored'
import { useValue } from '../foundation/field'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { Trigger } from '../foundation/trigger'
import { floating, textStyle } from '../theme/theme'

export interface IPopoverProps {
  /** The element the panel opens beside: a control with `onPress`, such as an `IButton`. */
  children?: ReactElement
  title?: ReactNode
  content?: ReactNode
  placement?: IspaPlacement
  /** Open or not. Left out, the popover opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Of the panel. */
  style?: StyleProp<ViewStyle>
}

/**
 * Panel with a title and content that opens beside an element on a press. A press elsewhere and the back button close it.
 *
 * Contract: packages/contracts/components/popover.md
 */
export function IPopover({ children, title, content, placement = 'top', open, onOpenChange, style }: IPopoverProps) {
  const { theme } = useIspaConfig()
  const anchor = useRef<ViewRef>(null)
  const [shown, setShown] = useValue(open, false, onOpenChange)
  return (
    <>
      <Trigger ref={anchor} expanded={shown} onPress={() => setShown(!shown)}>
        {children}
      </Trigger>
      <Anchored open={shown} onClose={() => setShown(false)} anchor={anchor} placement={placement}>
        <View
          role="dialog"
          accessibilityLabel={typeof title === 'string' ? title : undefined}
          style={[
            floating(theme),
            {
              flexShrink: 1,
              minWidth: title ? 177 : undefined,
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius,
              borderWidth: 1,
              borderColor: theme.colors.border,
            },
            style,
          ]}
        >
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 12 }}>
            {title ? (
              <View style={{ marginBottom: 8 }}>
                <Content accessibilityRole="header" style={textStyle(theme, 15, { weight: '600' })}>
                  {title}
                </Content>
              </View>
            ) : null}
            <Content style={textStyle(theme, 15)}>{content}</Content>
          </ScrollView>
        </View>
      </Anchored>
    </>
  )
}
