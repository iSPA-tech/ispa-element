'use client'

/*
 * What it does: Formatted number that animates to a new value, by counting up or by rolling its digits like an odometer.
 * Needs: @ispa-tech/element-css/count.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/count
 */
import { bemClasses, countRecipe, createCounter, odometerDigits, watchExpressiveMotion, type Counter } from '@ispa-tech/element-core'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export interface ICountProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  value?: number | null
  /** `countup` or `odometer`. */
  mode?: 'countup' | 'odometer'
  format?: Intl.NumberFormatOptions
  /** Shown when there is no number. */
  placeholder?: string
  /** Duration token name: `base` reads `--transition-duration-base`. */
  duration?: string
  /** BCP 47 locale for the number. */
  locale?: string
}

export function ICount({ value = null, mode = 'countup', format, placeholder = '—', duration = 'base', locale = 'en-US', className, ...rest }: ICountProps) {
  const root = useRef<HTMLSpanElement>(null)
  const formatter = new Intl.NumberFormat(locale, format)
  // Only a finite number is a value; anything else shows the placeholder.
  const amount = Number.isFinite(value) ? value : null
  const finalText = amount == null ? placeholder : formatter.format(amount)

  const [state, setState] = useState<{ shown: number | null; animating: boolean }>({ shown: amount, animating: false })
  // The counter outlives renders and reads the newest props through this.
  const latest = useRef({ amount, mode, duration, decimals: 0 })
  const previous = useRef(amount)
  const counter = useRef<Counter | null>(null)

  useLayoutEffect(() => {
    latest.current = { amount, mode, duration, decimals: formatter.resolvedOptions().maximumFractionDigits ?? 0 }
    counter.current ??= createCounter({
      value: () => latest.current.amount,
      element: () => root.current,
      duration: () => latest.current.duration,
      // Odometer digits are moved by CSS, not counted.
      enabled: () => latest.current.mode === 'countup',
      maxDecimals: () => latest.current.decimals,
      onChange: (shown, animating) => setState({ shown, animating }),
    })
  })
  useLayoutEffect(() => {
    if (Object.is(previous.current, amount)) return
    counter.current!.change(amount, previous.current)
    previous.current = amount
  }, [amount])
  useLayoutEffect(() => () => counter.current!.stop(), [mode])
  // Under the expressive layer the number counts up once when it first scrolls into view.
  useEffect(
    () =>
      watchExpressiveMotion(
        () => root.current,
        (on) => {
          if (on && latest.current.mode === 'countup') counter.current!.intro()
        },
      ),
    [],
  )

  const odometer = mode === 'odometer' && amount != null
  const columns = odometer ? odometerDigits(finalText) : []
  const { root: block, parts } = bemClasses(countRecipe, { duration, odometer })
  // The visible part is hidden from assistive technology whenever it is not the final value as plain text.
  const hidden = odometer || state.animating

  return (
    <span {...rest} ref={root} className={cx(block, className)}>
      <span data-part="value" aria-hidden={hidden ? 'true' : undefined} className={parts.value}>
        {odometer
          ? columns.map((c, i) =>
              // Keyed from the right, so the units column stays the units column when the number grows.
              c.digit === null ? (
                <span key={columns.length - i} className={parts.still}>
                  {c.char}
                </span>
              ) : (
                <span key={columns.length - i} data-part="digit-column" className={parts.column}>
                  <span className={parts.strip} style={{ '--d': c.digit } as CSSProperties}>
                    {Array.from({ length: 10 }, (_, n) => (
                      <span key={n} className={parts.cell}>
                        {n}
                      </span>
                    ))}
                  </span>
                </span>
              ),
            )
          : state.shown == null
            ? placeholder
            : formatter.format(state.shown)}
      </span>
      {hidden && (
        <span data-part="final-text" className={parts.final}>
          {finalText}
        </span>
      )}
    </span>
  )
}
