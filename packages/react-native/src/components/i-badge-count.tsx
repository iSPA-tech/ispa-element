import { memo, type ReactNode, type Ref } from 'react'
import { I18nManager, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IBadgeCountProps {
  ref?: Ref<ViewRef>
  /** What the count sits on. Without it the count stands alone. */
  children?: ReactNode
  count?: number | string | null
  /** A small dot in place of the number. */
  dot?: boolean
  /** Above this, the count shows as `99+`. */
  overflowCount?: number
  showZero?: boolean
  /** A coloured dot before `text`, inline: `success`, `processing`, `default`, `error` or `warning`. */
  status?: string
  text?: string
  /** `[x, y]` from the top end corner: to the end and down. */
  offset?: [number, number]
  /** What a screen reader says in place of the number or the dot. */
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Count or dot on the top end corner of an element, or a status dot with a text.
 *
 * Contract: packages/contracts/components/badge-count.md
 */
export const IBadgeCount = memo(function IBadgeCount({ ref, children, count = null, dot, overflowCount = 99, showZero, status, text, offset, label, style, testID }: IBadgeCountProps) {
  const { theme } = useIspaConfig()
  const c = theme.colors

  if (status) {
    const color = status === 'success' ? c.success : status === 'processing' ? c.info : status === 'error' ? c.danger : status === 'warning' ? c.warning : c.inkFaint
    return (
      <View ref={ref} testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%', gap: 8 }, style]}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        {text ? <Text style={[textStyle(theme, 15), { flexShrink: 1 }]}>{text}</Text> : null}
      </View>
    )
  }

  const wraps = children != null && typeof children !== 'boolean'
  const n = Number(count)
  const shown = count === null || count === '' || (n === 0 && !showZero) ? null : Number.isNaN(n) ? String(count) : n > overflowCount ? `${overflowCount}+` : String(n)
  const rtl = I18nManager.isRTL
  const mark =
    dot || shown !== null ? (
      <View
        accessible={label !== undefined}
        accessibilityLabel={label}
        style={[
          dot
            ? { width: 10, height: 10, borderRadius: 5 }
            : { minWidth: 20, minHeight: 20, borderRadius: 999, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
          { backgroundColor: c.danger, borderWidth: 1, borderColor: c.surface, pointerEvents: 'none' },
          wraps && { position: 'absolute', top: offset?.[1] ?? 0, end: -(offset?.[0] ?? 0), transform: [{ translateX: rtl ? '-50%' : '50%' }, { translateY: '-50%' }] },
        ]}
      >
        {dot ? null : (
          <Text numberOfLines={1} maxFontSizeMultiplier={1.5} style={textStyle(theme, 12, { weight: '500', color: '#ffffff', height: 1.3, tabular: true })}>
            {shown}
          </Text>
        )}
      </View>
    ) : null

  return (
    // The row keeps the box as wide as what it holds, so that the mark stays on its corner.
    <View ref={ref} testID={testID} style={[{ flexDirection: 'row', maxWidth: '100%' }, style]}>
      <View style={{ flexShrink: 1 }}>
        <Content style={textStyle(theme, 15)}>{children}</Content>
        {mark}
      </View>
    </View>
  )
})
