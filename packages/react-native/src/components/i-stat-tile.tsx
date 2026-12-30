import { splitStatUnit, statDelta, statDeltaText } from '@ispa-tech/element-core/stat'
import { useContext, useEffect, useState, type ReactNode } from 'react'
import { Animated, I18nManager, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useIspaConfig } from '../config'
import { StatStripContext, useCountUp } from '../foundation/figures'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { Content } from '../foundation/text'
import { FocusRing, Touch } from '../foundation/touch'
import { formatFigure } from '../intl'
import { textStyle } from '../theme/theme'

export interface IStatTileProps {
  /** Caption, sentence case, up to two lines. */
  label?: string
  /** Small text under the value. */
  description?: ReactNode
  /** Main figure. Non-numeric text is shown as it is. */
  value?: number | string | null
  /** Change in percent; wins over `previous`. */
  delta?: number | null
  /** The value of the period before; without `delta` the change is derived from it when it is above 0. */
  previous?: number | null
  /** "Lower is better": an increase gets the bad colour. */
  reverse?: boolean
  format?: 'number' | 'currency' | 'percent'
  /** Most decimals shown for a plain number. */
  fractionDigits?: number
  /** ISO 4217 code used when `format` is `currency`. */
  currency?: string
  /** Short from one million up; a screen reader still gets the full value. */
  compact?: boolean
  /** Small muted text after the value. */
  suffix?: string
  /** Fill of a thin meter under the value, 0 to 100. */
  meter?: number | null
  /** Short status chip under the value, coloured by `tone`. */
  badge?: string
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  /** Colours the value itself; a zero keeps the ink colour. */
  valueTone?: 'success' | 'warning' | 'danger'
  /** A block in place of the value. */
  loading?: boolean
  /** The points of a small line under the value. It is drawn when one is above zero. */
  spark?: number[] | null
  /** The chart colour of the line. */
  sparkSlot?: 1 | 2 | 3 | 4 | 5
  /** Drawn under the value, such as a chart of your own. */
  chart?: ReactNode
  /** Makes the tile a button. */
  onPress?: () => void
  /** BCP 47 locale for the numbers. */
  locale?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A dashboard figure: a label, a value with a muted unit, and an optional change, small chart, meter and badge.
 *
 * Contract: packages/contracts/components/stat-tile.md
 */
export function IStatTile({
  label = '', description, value = 0, delta = null, previous = null, reverse, format = 'number', fractionDigits = 0, currency = 'VND', compact = true, suffix,
  meter = null, badge, tone = 'default', valueTone, loading = false, spark, sparkSlot = 1, chart, onPress, locale: ownLocale, style, testID,
}: IStatTileProps) {
  const config = useIspaConfig()
  const { theme, reducedMotion } = config
  const { colors } = theme
  const strip = useContext(StatStripContext)
  const locale = ownLocale ?? strip?.locale ?? config.locale
  const n = value === null || value === '' ? NaN : Number(value)
  const amount = Number.isFinite(n) ? n : null
  const shown = useCountUp(amount, reducedMotion || loading ? 0 : theme.motion.slow)
  const write = (of: number, short: boolean) => formatFigure(of, { locale, format, fractionDigits, currency }, short)
  const { main, unit, before } = splitStatUnit(shown === null ? String(value ?? '-') : write(shown, compact))
  const sign = (text: string) => <Text style={textStyle(theme, 15, { weight: '500', color: 'inkMuted' })}>{text}</Text>
  const change = statDelta(amount, delta, previous)
  const good = change === null || change === 0 ? null : (reverse ? change < 0 : change > 0)
  const ink = amount !== 0 && valueTone ? colors[`${valueTone}Ink`] : colors.ink
  const percent = typeof meter === 'number' && Number.isFinite(meter) ? Math.min(100, Math.max(0, meter)) : null
  const toned = tone === 'default' ? { fill: colors.surfaceSunken, ink: colors.inkMuted } : { fill: colors[`${tone}Soft`], ink: colors[`${tone}Ink`] }
  const moved = good === null ? { fill: colors.surfaceSunken, ink: colors.inkMuted } : good ? { fill: colors.successSoft, ink: colors.successInk } : { fill: colors.dangerSoft, ink: colors.dangerInk }
  const small = textStyle(theme, 13, { color: 'inkMuted' })

  const body = (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
        {/* Only for a figure that needs someone; a zero is never a warning. */}
        {amount !== 0 && (tone === 'warning' || tone === 'danger') && (
          <View testID="ispa-stat-dot" style={{ width: 7, height: 7, borderRadius: 4, marginTop: 6, backgroundColor: colors[tone] }} />
        )}
        <Text numberOfLines={2} style={[small, { flexShrink: 1 }]}>
          {label}
        </Text>
      </View>
      {loading ? (
        <Skeleton />
      ) : (
        <>
          <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={amount === null ? undefined : write(amount, false)} style={textStyle(theme, 26, { weight: '600', color: ink, height: 1.25, tabular: true })}>
            {unit && before ? sign(unit) : null}
            {main}
            {unit && !before ? sign(` ${unit}`) : null}
          </Text>
          {(Boolean(suffix) || change !== null) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              {change !== null && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 4, backgroundColor: moved.fill }}>
                  {change !== 0 && <IIcon icon={change > 0 ? icons.arrowUp : icons.arrowDown} size={12} color={moved.ink} />}
                  <Text style={textStyle(theme, 12, { weight: '500', color: moved.ink, tabular: true })}>{statDeltaText(change, locale)}</Text>
                </View>
              )}
              {suffix ? <Text style={textStyle(theme, 13, { weight: '500', color: 'inkMuted', tabular: true })}>{suffix}</Text> : null}
            </View>
          )}
          {chart}
          {spark?.some((point) => point > 0) && <Spark points={spark} color={colors[`chart${sparkSlot}`] ?? colors.chart1} />}
          {percent !== null && (
            <View style={{ height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.border }}>
              <View style={{ width: `${percent}%`, height: 4, backgroundColor: tone === 'warning' ? colors.warning : tone === 'danger' ? colors.danger : colors.primary }} />
            </View>
          )}
          {badge ? (
            <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: toned.fill }}>
              <Text style={textStyle(theme, 12, { weight: '500', color: toned.ink })}>{badge}</Text>
            </View>
          ) : null}
        </>
      )}
      {description ? <Content style={small}>{description}</Content> : null}
    </View>
  )

  const card = (fill: string): ViewStyle => ({
    flexGrow: 1,
    padding: 14,
    backgroundColor: fill,
    // A tile inside a strip is a cell of it, without an edge of its own.
    ...(strip ? null : { borderWidth: 1, borderColor: colors.border, borderRadius: theme.radius }),
  })
  const grow: StyleProp<ViewStyle> = [strip && { flexGrow: 1, justifyContent: 'flex-start' }, style]

  if (!onPress) {
    return (
      <View testID={testID} accessible accessibilityState={{ busy: loading || undefined }} style={[card(colors.surface), grow]}>
        {body}
      </View>
    )
  }
  return (
    <Touch testID={testID} onPress={onPress} accessibilityRole="button" accessibilityState={{ busy: loading || undefined }} style={grow}>
      {({ active, focused }) => (
        <View style={card(active ? colors.surfaceHover : colors.surface)}>
          {body}
          {/* Inside a strip, which clips, the ring stays within the cell. */}
          <FocusRing visible={focused} radius={strip ? 0 : theme.radius} gap={strip ? -4 : 0} />
        </View>
      )}
    </Touch>
  )
}

/** The pulsing block of a value that is loading. */
function Skeleton() {
  const { theme, reducedMotion } = useIspaConfig()
  const [pulse] = useState(() => new Animated.Value(1))
  useEffect(() => {
    if (reducedMotion) return
    const step = (toValue: number) => Animated.timing(pulse, { toValue, duration: 1000, useNativeDriver: true, isInteraction: false })
    const loop = Animated.loop(Animated.sequence([step(0.5), step(1)]))
    loop.start()
    return () => loop.stop()
  }, [pulse, reducedMotion])
  return <Animated.View testID="ispa-stat-skeleton" style={{ width: 80, height: 28, borderRadius: 4, backgroundColor: theme.colors.surfaceSunken, opacity: pulse }} />
}

function Spark({ points, color }: { points: number[]; color: string }) {
  const values = points.map((point) => (Number.isFinite(point) && point > 0 ? point : 0))
  if (values.length === 1) values.push(values[0]!)
  const top = Math.max(...values)
  const line = values.map((point, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1)) * 100} ${31 - (point / top) * 30}`).join('')
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 32, transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] }}>
      <Svg width="100%" height={32} viewBox="0 0 100 32" preserveAspectRatio="none">
        <Path d={`${line}L100 32L0 32z`} fill={color} fillOpacity={0.12} />
        <Path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  )
}
