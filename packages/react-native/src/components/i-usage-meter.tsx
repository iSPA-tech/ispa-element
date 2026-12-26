import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IIcon } from '../foundation/icon'
import { statusIcon } from '../foundation/icons'
import { textStyle } from '../theme/theme'

export interface IUsageMeterSegment {
  label: string
  value: number
  /** Without it the part takes the colour of the meter: primary, or warning and danger near and past the limit. */
  color?: 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral'
}

export interface IUsageMeterProps {
  /** The parts of the bar. */
  segments?: IUsageMeterSegment[]
  /** The limit. */
  max?: number
  /** Written after the numbers, such as `GB`. */
  unit?: string
  /** The share of `max` from which the meter warns, 0 to 1. */
  warnAt?: number
  /** The name of the meter. */
  label?: string
  /** BCP 47 locale for the numbers; left out, that of the provider. */
  locale?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

const number = (n: unknown) => (Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0)

/**
 * One bar split into labelled parts that shows how much of a limit is used, with a legend and a warning in words.
 *
 * Contract: packages/contracts/components/usage-meter.md
 */
export function IUsageMeter({ segments = [], max = 100, unit = '', warnAt = 0.8, label, locale, style, testID }: IUsageMeterProps) {
  const config = useIspaConfig()
  const { theme, t } = config
  const { colors } = theme
  const values = segments.map((segment) => number(segment.value))
  const total = values.reduce((sum, n) => sum + n, 0)
  const limit = number(max)
  const threshold = Number.isFinite(warnAt) ? Math.min(1, Math.max(0, warnAt)) : 0.8
  // Past the limit (or with no limit) the shares are taken from the total, so the bar never runs past its end.
  const base = Math.max(limit, total)
  const full = total > 0 && (limit <= 0 || total >= limit)
  const near = !full && total > 0 && total / limit >= threshold
  const write = (n: number) => `${new Intl.NumberFormat(locale ?? config.locale).format(n)}${unit ? ` ${unit}` : ''}`
  const used = t('ispa.usage-meter.used', '{used} of {max} used', { used: write(total), max: write(limit) })
  const note = full ? t('ispa.usage-meter.full', 'Limit reached') : near ? t('ispa.usage-meter.warning', 'Almost at the limit') : ''
  const colorOf = (color: IUsageMeterSegment['color']) =>
    color === 'neutral' ? colors.borderStrong : ((color && colors[color]) || (full ? colors.danger : near ? colors.warning : colors.primary))
  // In the dark the sunken colour is that of the page, and the track would not show.
  const track = theme.dark ? colors.border : colors.surfaceSunken
  const noteInk = full ? colors.dangerInk : colors.warningInk

  return (
    <View testID={testID} style={[{ gap: 8 }, style]}>
      {/* The title row and the bar are one stop: the name, and the used amount as its value. */}
      <View
        accessible
        role="meter"
        accessibilityLabel={label || used}
        accessibilityValue={{ min: 0, max: Math.round(limit), now: Math.round(Math.min(total, limit)), text: note ? `${used}. ${note}` : used }}
        style={{ gap: 8 }}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 4 }}>
          {label ? <Text style={textStyle(theme, 15, { weight: '500' })}>{label}</Text> : null}
          <Text style={textStyle(theme, 15, { color: 'inkMuted', tabular: true })}>{used}</Text>
        </View>
        <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: track }}>
          {segments.map((segment, i) =>
            values[i]! > 0 ? (
              <View
                key={i}
                testID="ispa-usage-segment"
                style={{ width: `${(values[i]! / base) * 100}%`, backgroundColor: colorOf(segment.color), borderEndWidth: i < segments.length - 1 ? 1 : 0, borderColor: track }}
              />
            ) : null,
          )}
        </View>
      </View>
      {segments.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
          {segments.map((segment, i) => (
            <View key={i} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colorOf(segment.color) }} />
              <Text style={[textStyle(theme, 15, { color: 'inkMuted', tabular: true }), { flexShrink: 1 }]}>
                {segment.label} <Text style={{ color: colors.ink }}>{write(values[i]!)}</Text>
              </Text>
            </View>
          ))}
        </View>
      )}
      {note ? (
        <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IIcon icon={statusIcon(full ? 'danger' : 'warning')} size={16} color={noteInk} />
          <Text style={[textStyle(theme, 15, { weight: '500', color: noteInk }), { flexShrink: 1 }]}>{note}</Text>
        </View>
      ) : null}
    </View>
  )
}
