import { useWindowDimensions, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { FocusRing, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import { IButton } from './i-button'

export interface IRatingSummaryProps {
  /** The average score. */
  average?: number
  /** The number of reviews. */
  count?: number
  /** Review counts by star: `{ 5: 120, 4: 40 }`. A missing level counts as 0. */
  distribution?: Record<string | number, number>
  /** The best score; sets the number of stars. */
  max?: number
  /** Turns the rows into buttons that pick a star level. */
  filterable?: boolean
  /** The star level picked as a filter, or `null`. Left out, the component keeps the choice itself. */
  value?: number | null
  onChange?: (star: number | null) => void
  /** BCP 47 locale for the numbers; left out, that of the provider. */
  locale?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

// A count from an API can be numeric text.
const finite = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0)

/**
 * The average score, the number of reviews and a bar for each star level. With `filterable` a row picks its level as a filter.
 *
 * Contract: packages/contracts/components/rating-summary.md
 */
export function IRatingSummary({ average = 0, count = 0, distribution, max = 5, filterable, value, onChange, locale, style, testID }: IRatingSummaryProps) {
  const config = useIspaConfig()
  const { theme, t } = config
  const { colors } = theme
  const { fontScale } = useWindowDimensions()
  const [picked, pick] = useValue<number | null>(value, null, onChange)
  const total = Math.max(0, finite(count))
  const best = Math.max(1, Math.floor(finite(max)) || 5)
  const score = Math.min(best, Math.max(0, finite(average)))
  const write = (n: number, digits?: number) =>
    new Intl.NumberFormat(locale ?? config.locale, digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)
  const rows = [5, 4, 3, 2, 1].map((star) => {
    const n = Math.max(0, finite(distribution?.[star]))
    return { star, n, text: write(n), share: total > 0 ? Math.min(1, n / total) : 0 }
  })
  const countWidth = Math.max(36, ...rows.map((row) => row.text.length * 9)) * fontScale

  return (
    <View testID={testID} style={[{ gap: 12 }, style]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 4 }}>
        {/* The stars say the score. */}
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={textStyle(theme, 36, { weight: '600', tabular: true, height: 1.2 })}>
          {write(score, 1)}
        </Text>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <View accessible accessibilityRole="image" accessibilityLabel={t('ispa.rate.value', '{value} of {count} stars', { value: write(score), count: best })} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
            {Array.from({ length: best }, (_, i) => (
              <View key={i}>
                <IIcon icon={icons.star} size={18} color={colors.borderStrong} />
                {score >= i + 0.5 && (
                  <View style={{ position: 'absolute', start: 0, width: score >= i + 1 ? 18 : 9, overflow: 'hidden' }}>
                    <IIcon icon={icons.star} size={18} color={colors.bandWait} />
                  </View>
                )}
              </View>
            ))}
          </View>
          <Text style={textStyle(theme, 15, { color: 'inkMuted' })}>
            {total === 1 ? t('ispa.rating-summary.review', '{count} review', { count: write(total) }) : t('ispa.rating-summary.reviews', '{count} reviews', { count: write(total) })}
          </Text>
        </View>
      </View>
      <View style={{ gap: filterable ? 0 : 4 }}>
        {rows.map(({ star, text, share }) => {
          const on = filterable === true && picked === star
          const line = (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[textStyle(theme, 14, { color: on ? 'ink' : 'inkMuted', tabular: true }), { minWidth: 58 * fontScale }]}>
                {star === 1 ? t('ispa.rating-summary.star', '{n} star', { n: write(star) }) : t('ispa.rating-summary.stars', '{n} stars', { n: write(star) })}
              </Text>
              {/* In the dark the sunken colour is that of the page, and the track would not show. */}
              <View style={{ flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: theme.dark ? (on ? colors.borderStrong : colors.border) : on ? colors.border : colors.surfaceSunken }}>
                <View testID="ispa-rating-fill" style={{ width: `${share * 100}%`, height: 8, backgroundColor: colors.bandWait }} />
              </View>
              <Text style={[textStyle(theme, 14, { color: 'inkMuted', tabular: true }), { minWidth: countWidth, textAlign: 'right' }]}>{text}</Text>
            </View>
          )
          if (!filterable) {
            return (
              <View key={star} accessible style={{ paddingHorizontal: 4, paddingVertical: 2 }}>
                {line}
              </View>
            )
          }
          return (
            <Touch key={star} onPress={() => pick(on ? null : star)} accessibilityRole="button" accessibilityState={{ selected: on }}>
              {({ active, focused }) => (
                <View
                  style={{
                    minHeight: theme.tapTarget,
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    borderRadius: theme.radius,
                    backgroundColor: on ? (theme.dark ? colors.surfaceHover : colors.surfaceSunken) : active ? colors.surfaceHover : 'transparent',
                  }}
                >
                  {line}
                  <FocusRing visible={focused} radius={theme.radius} gap={0} />
                </View>
              )}
            </Touch>
          )
        })}
      </View>
      {filterable && picked !== null && (
        <IButton variant="link" style={{ alignSelf: 'flex-start' }} onPress={() => pick(null)}>
          {t('ispa.rating-summary.clear', 'Clear filter')}
        </IButton>
      )}
    </View>
  )
}
