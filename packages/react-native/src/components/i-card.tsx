import type { ReactNode, Ref } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import { ISkeleton } from './i-skeleton'

export interface ICardProps {
  ref?: Ref<ViewRef>
  /** Cut after one line. Give a `Text` with the role `header` when the card is a section of the page. */
  title?: ReactNode
  /** Content at the end of the title bar. */
  extra?: ReactNode
  size?: 'default' | 'small'
  bordered?: boolean
  /** Shows skeleton lines in place of the content. */
  loading?: boolean
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Bordered box that groups related content under an optional title bar. It takes the width of its parent.
 *
 * Contract: packages/contracts/components/card.md
 */
export function ICard({ ref, title, extra, size = 'default', bordered = true, loading, children, style, testID }: ICardProps) {
  const { theme } = useIspaConfig()
  const c = theme.colors
  const small = size === 'small'
  const side = small ? 12 : 24
  return (
    <View
      ref={ref}
      testID={testID}
      accessibilityState={{ busy: loading || undefined }}
      style={[{ alignSelf: 'stretch', overflow: 'hidden', backgroundColor: c.surface, borderRadius: theme.cardRadius }, style]}
    >
      {title || extra ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: small ? 44 : 56, paddingHorizontal: side, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: c.border }}>
          <View style={{ flex: 1 }}>
            <Content numberOfLines={1} style={textStyle(theme, small ? 15 : 17, { weight: '600' })}>
              {title}
            </Content>
          </View>
          {extra ? (
            <View style={{ flexShrink: 1, maxWidth: '55%' }}>
              <Content style={textStyle(theme, 15)}>{extra}</Content>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={{ padding: side }}>{loading ? <ISkeleton lines={4} /> : <Content style={textStyle(theme, 15, { height: 1.5 })}>{children}</Content>}</View>
      {bordered && <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', borderWidth: 1, borderColor: c.border, borderRadius: theme.cardRadius }]} />}
    </View>
  )
}
