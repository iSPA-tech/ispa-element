import { useEffect, useRef, type ReactNode } from 'react'
import { I18nManager, ScrollView, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldContext } from '../foundation/field'
import { icons } from '../foundation/icons'
import { useInsets } from '../foundation/insets'
import { Panel, Sheet } from '../foundation/panel'
import { Content } from '../foundation/text'
import { IconButton } from '../foundation/touch'
import { floating, textStyle } from '../theme/theme'

export interface IDrawerProps {
  open: boolean
  /** The person asked to close: the close button, the back button, a press on the dark area or a drag. The app decides whether to close. */
  onClose?: () => void
  /** The drawer has opened or closed. */
  onAfterOpenChange?: (open: boolean) => void
  title?: ReactNode
  /** Content at the end of the header. */
  extra?: ReactNode
  footer?: ReactNode
  /** The edge it comes from. */
  placement?: 'bottom' | 'top' | 'left' | 'right'
  /** Of a drawer at the left or right: 378, at most 85% of the screen. */
  width?: number
  /** Of a drawer at the top; at the bottom the least height of the body. Left out, the height of the content. */
  height?: number
  /** Show the close button. */
  closable?: boolean
  /** A press on the dark area asks to close. False leaves only the buttons of the drawer: no press beside it, drag or back button. */
  maskClosable?: boolean
  children?: ReactNode
  /** Of the panel at the top, left or right; of the body at the bottom. */
  style?: StyleProp<ViewStyle>
}

/**
 * Panel that slides in from an edge of the screen, with a title, a body that scrolls and an optional footer. From the bottom, the default, it
 * is a sheet.
 *
 * Contract: packages/contracts/components/drawer.md
 */
export function IDrawer(props: IDrawerProps) {
  const { open, onClose, onAfterOpenChange, title, placement = 'bottom', maskClosable = true } = props
  const { theme } = useIspaConfig()
  const opened = useRef(false)
  const changed = useRef(onAfterOpenChange)
  useEffect(() => void (changed.current = onAfterOpenChange))
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      opened.current = true
      changed.current?.(true)
    }, theme.motion.slow)
    return () => clearTimeout(timer)
  }, [open, theme])
  const closed = () => {
    if (opened.current) changed.current?.(false)
    opened.current = false
  }
  return (
    <Panel open={open} side={placement} dismissible={maskClosable} onClose={() => onClose?.()} onClosed={closed} label={typeof title === 'string' ? title : undefined}>
      <FieldContext.Provider value={null}>{placement === 'bottom' ? <Bottom {...props} /> : <Side {...props} placement={placement} />}</FieldContext.Provider>
    </Panel>
  )
}

function Bottom({ onClose, title, extra, footer, height, closable = true, children, style }: IDrawerProps) {
  const { theme } = useIspaConfig()
  return (
    <Sheet
      title={typeof title === 'string' ? title : undefined}
      header={
        (extra || (title && typeof title !== 'string')) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
            {title && typeof title !== 'string' ? <View style={{ flex: 1 }}>{title}</View> : null}
            {extra}
          </View>
        )
      }
      footer={footer}
      onClose={closable ? () => onClose?.() : undefined}
    >
      <View style={[{ minHeight: height, paddingTop: 4 }, style]}>
        <Content style={textStyle(theme, 15)}>{children}</Content>
      </View>
    </Sheet>
  )
}

function Side({ onClose, title, extra, footer, placement, width = 378, height, closable = true, children, style }: IDrawerProps & { placement: 'top' | 'left' | 'right' }) {
  const { theme, t } = useIspaConfig()
  const insets = useInsets()
  const screen = useWindowDimensions()
  const top = placement === 'top'
  const corner = theme.cardRadius + 4
  // The corners away from the edge. The edge is a side of the screen, also where the text runs from right to left.
  const inner = (placement === 'right') !== I18nManager.isRTL ? 'Start' : 'End'
  const corners: ViewStyle = top
      ? { borderBottomStartRadius: corner, borderBottomEndRadius: corner }
      : { [`borderTop${inner}Radius`]: corner, [`borderBottom${inner}Radius`]: corner }
  const line = { borderColor: theme.colors.border }
  return (
    <View
      style={[
        floating(theme),
        corners,
        { flexShrink: 1, backgroundColor: theme.colors.surface, paddingTop: insets.top, paddingBottom: top ? 0 : insets.bottom },
        top
          ? { width: '100%', height, maxHeight: Math.min(screen.height * 0.85, screen.height - insets.bottom) }
          : { width: Math.min(width, screen.width * 0.85), height: '100%', paddingStart: (placement === 'left') !== I18nManager.isRTL ? insets.left : 0 },
        style,
      ]}
    >
      {(title || extra || closable) && (
        <View
          style={[
            line,
            { borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 65, paddingVertical: 8, paddingStart: closable ? 8 : 20, paddingEnd: 20 },
          ]}
        >
          {closable && <IconButton icon={icons.close} label={t('ispa.drawer.close', 'Close')} onPress={() => onClose?.()} />}
          <View style={{ flex: 1 }}>
            <Content accessibilityRole="header" style={textStyle(theme, 18, { weight: '600' })}>
              {title}
            </Content>
          </View>
          {extra}
        </View>
      )}
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: top ? 0 : 1, flexShrink: 1 }} contentContainerStyle={{ padding: 20 }}>
        <Content style={textStyle(theme, 15)}>{children}</Content>
      </ScrollView>
      {footer && <View style={[line, { borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 12 }]}>{footer}</View>}
    </View>
  )
}
