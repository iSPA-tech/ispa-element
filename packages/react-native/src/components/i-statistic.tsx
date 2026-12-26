import { memo, type ReactNode } from 'react'
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext } from '../foundation/icon'
import { Content } from '../foundation/text'
import { textStyle } from '../theme/theme'
import { ICount } from './i-count'

export interface IStatisticProps {
  /** Caption over the value. */
  title?: ReactNode
  /** A number is formatted for the locale; any other text is shown as it is. */
  value?: number | string | null
  /** Number of decimals. Left out, the value keeps the decimals it has (three at most). */
  precision?: number
  prefix?: ReactNode
  suffix?: ReactNode
  /** The style of the value. */
  valueStyle?: StyleProp<TextStyle>
  /** BCP 47 locale for the number; left out, that of the provider. */
  locale?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A number with a title, formatted for the locale, with an optional prefix and suffix. It counts to a new value.
 *
 * Contract: packages/contracts/components/statistic.md
 */
export const IStatistic = memo(function IStatistic({ title, value = 0, precision, prefix, suffix, valueStyle, locale, style, testID }: IStatisticProps) {
  const { theme } = useIspaConfig()
  const n = value === null || value === '' ? NaN : Number(value)
  const figure = textStyle(theme, 26, { weight: '600', height: 1.3, tabular: true })
  const after = textStyle(theme, 17, { weight: '500' })
  return (
    <View testID={testID} accessible style={[{ gap: 4 }, style]}>
      {title ? <Content style={textStyle(theme, 15, { color: 'inkMuted' })}>{title}</Content> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
        <IconContext.Provider value={{ size: 20, color: theme.colors.ink }}>
          {prefix ? <Content style={figure}>{prefix}</Content> : null}
          {Number.isFinite(n) ? (
            <ICount value={n} format={precision === undefined ? undefined : { minimumFractionDigits: precision, maximumFractionDigits: precision }} locale={locale} style={[figure, valueStyle]} />
          ) : (
            <Text style={[figure, valueStyle]}>{value}</Text>
          )}
          {suffix ? <Content style={after}>{suffix}</Content> : null}
        </IconContext.Provider>
      </View>
    </View>
  )
})
