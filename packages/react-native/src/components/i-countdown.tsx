import { countdownParts, countdownTarget, startCountdown, type CountdownResult, type CountdownUnit } from '@ispa-tech/element-core/countdown'
import { memo, useEffect, useRef, useState } from 'react'
import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { textStyle } from '../theme/theme'

export type { CountdownUnit } from '@ispa-tech/element-core/countdown'

const ORDER: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds']

export interface ICountdownProps {
  /** The moment to count down to: an ISO 8601 string with an offset, epoch ms or a Date. Anything else shows the ended state. */
  to: string | number | Date
  /** The boxes to show. The largest one listed takes the remainder. */
  units?: CountdownUnit[]
  /** The name for a screen reader. */
  label?: string
  /** Write the target date under the boxes. */
  showDate?: boolean
  /** BCP 47 locale for the date; left out, that of the provider. */
  locale?: string
  /** `flip` draws each unit as a taller card with a hairline across the middle. */
  look?: 'default' | 'flip'
  /** The time ran out while the countdown was shown. */
  onFinish?: () => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * The time left until a date, ticking every second, with the date written below.
 *
 * Contract: packages/contracts/components/countdown.md
 */
export const ICountdown = memo(function ICountdown({ to, units = ORDER, label, showDate = true, locale, look = 'default', onFinish, style, testID }: ICountdownProps) {
  const config = useIspaConfig()
  const { theme, t } = config
  const { colors } = theme
  const target = countdownTarget(to)
  // A list written in the render is a new array each time: the effect goes by what is in it.
  const listedKey = ORDER.filter((unit) => units.includes(unit)).join()
  const [result, setResult] = useState<CountdownResult>(() => countdownParts(target, Date.now(), units))
  // What a screen reader was last told, which changes at most once a minute.
  const [spoken, setSpoken] = useState(result.parts)
  const finish = useRef(onFinish)
  useEffect(() => void (finish.current = onFinish))

  useEffect(() => {
    const active = listedKey.split(',') as CountdownUnit[]
    const coarse = active.some((unit) => unit !== 'seconds')
    let running = false
    let spokenAt = 0
    return startCountdown(
      target,
      (next) => {
        setResult(next)
        if (next.done) {
          if (running) finish.current?.()
        } else if (coarse || Date.now() - spokenAt >= 60_000) {
          spokenAt = Date.now()
          // Without the seconds the same words come again and again, which a screen reader does not repeat.
          setSpoken(next.parts)
        }
        running = !next.done
      },
      active,
    )
  }, [target, listedKey])

  const names: Record<CountdownUnit, string> = {
    days: t('ispa.countdown.days', 'Days'),
    hours: t('ispa.countdown.hours', 'Hours'),
    minutes: t('ispa.countdown.minutes', 'Minutes'),
    seconds: t('ispa.countdown.seconds', 'Seconds'),
  }
  const listed = listedKey.split(',') as CountdownUnit[]
  // Seconds are left out of the words when a larger unit is listed; zeros are left out unless all are zero.
  const worded = listed.length > 1 ? listed.filter((unit) => unit !== 'seconds') : listed
  const nonZero = worded.filter((unit) => (spoken[unit] ?? 0) > 0)
  const words = (nonZero.length ? nonZero : worded.slice(-1)).map((unit) => `${spoken[unit] ?? 0} ${names[unit].toLowerCase()}`).join(', ')
  const ended = t('ispa.countdown.ended', 'Ended')
  const flip = look === 'flip'
  const date = Number.isNaN(new Date(target).getTime())
    ? null
    : new Intl.DateTimeFormat(locale ?? config.locale, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(target)

  return (
    <View testID={testID} style={[{ gap: 8 }, style]}>
      <View
        accessible
        accessibilityRole="timer"
        accessibilityLabel={label || t('ispa.countdown.label', 'Countdown')}
        accessibilityValue={{ text: result.done ? ended : t('ispa.countdown.left', '{time} left', { time: words }) }}
      >
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {/* The boxes keep their place when the time is over. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: result.done ? 0 : 1 }}>
            {listed.map((unit) => (
              <View key={unit} style={{ minWidth: 64, gap: 4 }}>
                <View
                  style={{
                    minHeight: flip ? 68 : 56,
                    paddingHorizontal: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.surfaceSunken,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: theme.radius,
                  }}
                >
                  {/* Behind the digits, so that it does not strike them through. */}
                  {flip && <View style={{ position: 'absolute', start: 0, end: 0, height: 1, backgroundColor: colors.borderStrong }} />}
                  <Text style={textStyle(theme, flip ? 34 : 26, { weight: '600', tabular: true, height: 1.2 })}>{String(result.parts[unit] ?? 0).padStart(2, '0')}</Text>
                </View>
                <Text style={[textStyle(theme, 13, { color: 'inkMuted' }), { textAlign: 'center' }]}>{names[unit]}</Text>
              </View>
            ))}
          </View>
          {result.done && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, justifyContent: 'center' }}>
              <Text style={textStyle(theme, 18, { weight: '600' })}>{ended}</Text>
            </View>
          )}
        </View>
      </View>
      {showDate && date !== null && <Text style={textStyle(theme, 15, { color: 'inkMuted' })}>{date}</Text>}
    </View>
  )
})
