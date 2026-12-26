import { I18nManager, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { FocusRing, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface Crumb {
  key?: string
  label: string
  /** Makes the crumb a link. Without it the crumb is plain text, such as a category without a page. */
  onPress?: () => void
}

export interface IBreadcrumbProps {
  /** The trail from the home page down to the current page, which is shown as text. */
  items: Crumb[]
  separator?: 'chevron' | 'slash'
  /** The name of the navigation for a screen reader. */
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * The trail from the home page to the current page. It wraps to more lines, and a long label ends in an ellipsis.
 *
 * Contract: packages/contracts/components/breadcrumb.md
 */
export function IBreadcrumb({ items, separator = 'chevron', label, style, testID }: IBreadcrumbProps) {
  const { theme, t } = useIspaConfig()
  const { colors } = theme
  const text = (crumb: Crumb, color: string, weight: '400' | '500' = '400') => (
    <Text numberOfLines={1} style={[textStyle(theme, 15, { color, weight }), { maxWidth: 256, flexShrink: 1 }]}>
      {crumb.label}
    </Text>
  )
  return (
    <View
      testID={testID}
      role="navigation"
      accessibilityLabel={label || t('ispa.breadcrumb.label', 'Breadcrumb')}
      style={[{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }, style]}
    >
      {items.map((crumb, index) => {
        const last = index === items.length - 1
        return (
          <View key={crumb.key ?? index} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: theme.tapTarget, maxWidth: '100%' }}>
            {!last && crumb.onPress ? (
              <Touch onPress={crumb.onPress} accessibilityRole="link" accessibilityLabel={crumb.label} style={{ flexShrink: 1 }}>
                {({ active, focused }) => (
                  <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                    {text(crumb, active ? colors.ink : colors.inkMuted)}
                    <FocusRing visible={focused} radius={4} />
                  </View>
                )}
              </Touch>
            ) : (
              <View accessible accessibilityState={{ selected: last || undefined }} style={{ flexDirection: 'row', flexShrink: 1 }}>
                {text(crumb, last ? colors.ink : colors.inkMuted, last ? '500' : '400')}
              </View>
            )}
            {!last && (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {separator === 'slash' ? (
                  <Text style={textStyle(theme, 15, { color: 'inkMuted' })}>/</Text>
                ) : (
                  <IIcon icon={I18nManager.isRTL ? icons.chevronLeft : icons.chevronRight} size={16} color={colors.inkFaint} />
                )}
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}
