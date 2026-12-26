'use client'

/*
 * What it does: Switch between two to five options, with an indicator that slides to the chosen one.
 * Needs: @ispa-tech/element-css/segmented.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/segmented
 */
import { bemClasses, measureIndicator, moveIndicator, observeIndicator, rovingKeys, segmentedRecipe, type IndicatorBox } from '@ispa-tech/element-core'
import { useCallback, useEffect, useLayoutEffect, useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { useGroupField } from '../field'

export interface ISegmentedOption {
  label: ReactNode
  value: string | number
  disabled?: boolean
}

/** `tabIndex` goes to the one option that is a tab stop; every other attribute goes to the group. */
export interface ISegmentedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Compared as text; `onChange` gives the option's own value. */
  value?: string | number | null
  onChange?: (value: string | number) => void
  /** Two to five options. */
  options?: ISegmentedOption[]
  /** `sm` or `md`. */
  size?: string
  disabled?: boolean
  /** A form sends the chosen value under this name. */
  name?: string
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function ISegmented({ value = null, onChange, options = [], size, disabled = false, name, tabIndex = 0, className, ...rest }: ISegmentedProps) {
  const field = useGroupField(rest)
  const { root, parts } = bemClasses(segmentedRecipe, { size })
  const track = useRef<HTMLDivElement>(null)
  const indicator = useRef<HTMLSpanElement>(null)
  // Where the indicator was last put: the start of the next move.
  const last = useRef<IndicatorBox | null>(null)

  const selected = value === null ? -1 : options.findIndex((o) => String(o.value) === String(value))
  // One tab stop: the chosen option, or the first enabled one when nothing is chosen.
  const tabStop = selected >= 0 ? selected : options.findIndex((o) => !o.disabled)

  const radios = () => Array.from(track.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])
  const activeOption = () => radios().find((el) => el.getAttribute('aria-checked') === 'true') ?? null
  const place = useCallback(() => {
    const box = track.current
    const mark = indicator.current
    if (!box || !mark) return
    const active = activeOption()
    mark.hidden = !active
    if (!active) {
      last.current = null
      return
    }
    const measure = measureIndicator(box, active)
    // The indicator scrolls with the options, so the group's own sideways scroll is added back.
    const next = { offset: measure.x + box.scrollLeft, size: measure.width }
    moveIndicator(mark, last.current, next, { offset: '--x', size: '--w', scale: '--sx' })
    last.current = next
  }, [])

  useBrowserLayoutEffect(() => {
    const stop = observeIndicator(track.current!, activeOption, place)
    // The first placement has no transition; later moves do.
    const frame = requestAnimationFrame(() => indicator.current?.setAttribute('data-ready', ''))
    return () => {
      cancelAnimationFrame(frame)
      stop()
      last.current = null
    }
  }, [place])
  // After the DOM has the new selection or the new labels.
  useBrowserLayoutEffect(place)

  function select(index: number, focus = false) {
    const option = options[index]
    if (!option || option.disabled || disabled) return
    if (index !== selected) onChange?.(option.value)
    if (focus) radios()[index]?.focus()
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = options.length
    let next = rovingKeys(event.nativeEvent, index, count)
    if (next === null) return
    event.preventDefault()
    // Disabled options are skipped in the direction of travel; Home looks forward and End looks back.
    const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
    for (let tries = 0; tries < count && options[next]?.disabled; tries++) next = (next + step + count) % count
    select(next, true)
  }

  return (
    <div role="radiogroup" aria-disabled={disabled || undefined} aria-invalid={field.invalid} aria-required={field.required} {...rest} {...field.aria} ref={track} className={cx(root, className)}>
      <span ref={indicator} className={parts.indicator} aria-hidden="true" hidden data-part="indicator" />
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className={parts.option}
          aria-checked={index === selected}
          aria-disabled={option.disabled || disabled || undefined}
          tabIndex={index === tabStop ? tabIndex : -1}
          onClick={() => select(index)}
          onKeyDown={(event) => keyDown(event, index)}
        >
          {option.label}
        </button>
      ))}
      {name && value !== null && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  )
}
