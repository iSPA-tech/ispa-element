'use client'

/*
 * What it does: The time left until a date, in days, hours, minutes and seconds, ticking every second, with the date written below.
 * Needs: @ispa-tech/element-css/countdown.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/countdown
 */
import { bemClasses, countdownRecipe, countdownTarget, countdownWords, startCountdown, type CountdownResult, type CountdownUnit } from '@ispa-tech/element-core'
import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

const ORDER: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds']
const WORD: Record<CountdownUnit, string> = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' }

export interface ICountdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The moment to count down to: an ISO 8601 string with an offset, epoch ms or a Date. Anything else shows the ended state. */
  to: string | number | Date
  /** The boxes to show. The largest one listed takes the remainder. */
  units?: CountdownUnit[]
  /** Accessible name. */
  label?: string
  /** Write the target date under the boxes. */
  showDate?: boolean
  /** BCP 47 locale for the date and the words. */
  locale?: string
  /** `default` or `flip`: each unit as a card with two digits. */
  look?: string
  /** The time ran out while the page was open. */
  onFinish?: () => void
}

export function ICountdown({ to, units = ORDER, label, showDate = true, locale = 'en-US', look, onFinish, className, ...rest }: ICountdownProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(countdownRecipe, { look })
  const target = countdownTarget(to)
  // A list written in the render is a new array each time: the effect goes by what is in it.
  const listed = ORDER.filter((unit) => units.includes(unit))
  const listedKey = listed.join()
  const [result, setResult] = useState<CountdownResult | null>(null)
  const [words, setWords] = useState('')
  const finish = useRef(onFinish)
  useEffect(() => void (finish.current = onFinish))
  // Whether the time was still running at the last tick, so that a date in the past does not count as one that ran out.
  const running = useRef(false)

  useEffect(() => {
    const active = listedKey.split(',') as CountdownUnit[]
    const coarse = active.some((unit) => unit !== 'seconds')
    let spokenAt = 0
    let spoken = ''
    return startCountdown(
      target,
      (next) => {
        setResult(next)
        if (next.done) {
          setWords('')
          if (running.current) finish.current?.()
        } else {
          // The spoken text changes at most once a minute: when the minute part changes, or (seconds only) after 60s.
          const now = countdownWords(next.parts, locale)
          if (!spoken || (coarse ? now !== spoken : Date.now() - spokenAt >= 60_000)) {
            spoken = now
            spokenAt = Date.now()
            setWords(now)
          }
        }
        running.current = !next.done
      },
      active,
    )
  }, [target, listedKey, locale])

  // The server does not know the time zone of the reader: it writes the date in UTC, and the first tick in the browser puts it right.
  const ticking = result !== null
  const date = useMemo(() => {
    const at = new Date(target)
    if (Number.isNaN(at.getTime())) return null
    return {
      iso: at.toISOString(),
      text: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short', timeZone: ticking ? undefined : 'UTC' }).format(at),
    }
  }, [target, locale, ticking])
  const ended = result?.done === true
  const shown = (unit: CountdownUnit) => (result ? String(result.parts[unit] ?? 0).padStart(2, '0') : '--')

  return (
    <div
      role="timer"
      aria-label={label || t('ispa.countdown.label', 'Countdown')}
      {...rest}
      className={cx(root, className)}
      data-state={ended ? 'ended' : 'running'}
      data-look={look ?? 'default'}
    >
      <div className={parts.frame}>
        <div className={parts.boxes} data-ended={ended} aria-hidden="true">
          {listed.map((unit) => (
            <div key={unit} className={parts.unit} data-part="unit">
              <span className={parts.value} data-part="value">
                {look === 'flip' ? (
                  // The key holds the digit, so only a changed digit is a new element and turns.
                  shown(unit).split('').map((digit, i) => (
                    <span key={`${i}${digit}`} className={parts.digit} data-part="digit">
                      {digit}
                    </span>
                  ))
                ) : (
                  <span key={shown(unit)} className={parts.number}>
                    {shown(unit)}
                  </span>
                )}
              </span>
              <span className={parts['unit-label']} data-part="unit-label">
                {t(`ispa.countdown.${unit}`, WORD[unit])}
              </span>
            </div>
          ))}
        </div>
        {ended && (
          <p className={parts.ended} data-part="ended">
            {t('ispa.countdown.ended', 'Ended')}
          </p>
        )}
      </div>
      {!ended && (
        <span className={parts.summary} data-part="summary">
          {words && t('ispa.countdown.left', '{time} left').replace('{time}', words)}
        </span>
      )}
      {showDate && date && (
        <p className={parts.date} data-part="date">
          <time dateTime={date.iso}>{date.text}</time>
        </p>
      )}
    </div>
  )
}
