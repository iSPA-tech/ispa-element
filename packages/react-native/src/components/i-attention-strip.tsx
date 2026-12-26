import type { Ref } from 'react'
import { Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import { IButton } from './i-button'

export interface AttentionItem {
  /** A stable name. It is also the end of the translation key of the label. */
  key: string
  /** `true` marks a yes or no condition, shown as "!". A row with 0 or `false` is not shown. */
  count: number | boolean
  /** Left out, the words of `key`. */
  label?: string
  /** What happens if this is left. */
  description?: string
  /** The text of the button. */
  action?: string
  /** `danger`; anything else is a warning. */
  tone?: 'warning' | 'danger'
  /** A filled button. */
  primary?: boolean
  /** Where the row is handled. Without it the row has no button, unless `disabled`. */
  onAction?: () => void
  disabled?: boolean
}

export interface IAttentionStripProps {
  ref?: Ref<ViewRef>
  items: AttentionItem[]
  /** Maximum number of rows shown. */
  max?: number
  title?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

const weight = (item: AttentionItem) => (item.count === true ? 1 : Number(item.count) || 0)

/**
 * Panel that lists what needs the operator, one row per item with a count, a label and a button. Without such rows it draws nothing.
 *
 * Contract: packages/contracts/components/attention-strip.md
 */
export function IAttentionStrip({ ref, items, max = 6, title, style, testID }: IAttentionStripProps) {
  const { theme, t } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const c = theme.colors
  // Danger first, then by count, both keeping the given order between equals.
  const rows = items
    .filter((item) => weight(item) > 0)
    .sort((a, b) => Number(b.tone === 'danger') - Number(a.tone === 'danger') || weight(b) - weight(a))
    .slice(0, Math.max(0, max))
  if (!rows.length) return null

  const chip = (text: string, danger: boolean, side: number, radius: number) => (
    <View style={{ minWidth: side, minHeight: side, paddingHorizontal: 8, borderRadius: radius, flexShrink: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? c.dangerSoft : c.warningSoft }}>
      <Text style={textStyle(theme, side >= 28 ? 15 : 13, { weight: '600', color: danger ? c.dangerInk : c.warningInk, height: 1.2, tabular: true })}>{text}</Text>
    </View>
  )

  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: theme.cardRadius }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border }}>
        <Text accessibilityRole="header" style={[textStyle(theme, 15, { weight: '600' }), { flexShrink: 1 }]}>
          {title ?? t('text.dashboard.attention.title', 'Needs attention')}
        </Text>
        {chip(String(rows.length), false, 26, 999)}
      </View>
      <View role="list">
        {rows.map((item, index) => {
          const words = item.key.replace(/[_.-]+/g, ' ').trim()
          const label = item.label ?? t(`text.dashboard.attention.${item.key}`, words.charAt(0).toUpperCase() + words.slice(1))
          return (
            <View
              key={item.key}
              role="listitem"
              // With little room for the text the button goes under it, at the end.
              style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', columnGap: 12, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: index ? 1 : 0, borderTopColor: c.border }}
            >
              <View accessible style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180 * fontScale, maxWidth: '100%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {chip(item.count === true ? '!' : String(item.count), item.tone === 'danger', 28, 8)}
                <View style={{ flex: 1 }}>
                  <Text style={textStyle(theme, 15, { weight: '500' })}>{label}</Text>
                  {item.description ? <Text style={textStyle(theme, 13, { color: 'inkMuted', height: 1.5 })}>{item.description}</Text> : null}
                </View>
              </View>
              {(item.onAction || item.disabled) && (
                <IButton size="sm" variant={item.primary ? 'primary' : 'default'} disabled={item.disabled} onPress={item.onAction} style={{ maxWidth: '100%' }}>
                  {item.action || t('text.dashboard.attention.open', 'Handle')}
                </IButton>
              )}
            </View>
          )
        })}
      </View>
    </View>
  )
}
