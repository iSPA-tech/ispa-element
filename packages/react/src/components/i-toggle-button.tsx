'use client'

/*
 * What it does: A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed, an
 * optional count and a loading state for a save in flight.
 * Needs: from @ispa-tech/element-css: toggle-button.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/toggle-button
 */
import { bemClasses, toggleButtonRecipe } from '@ispa-tech/element-core'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties } from 'react'
import { cx } from '../cx'

export interface IToggleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'children' | 'type'> {
  /** On or off. A press flips it; a new value from the page takes over. */
  pressed?: boolean
  onChange?: (pressed: boolean) => void
  /** The name of the button. It never changes with the state. */
  label?: string
  /** `heart` (default), `bookmark` or `star`. */
  icon?: string
  /** A number shown after the label; `null` shows none. The page owns it. */
  count?: number | null
  /** A save is in flight: presses are ignored and the button is busy. */
  loading?: boolean
  size?: string
}

// Outline paths on a 24px grid; the pressed form fills the same path.
const PATHS: Record<string, string> = {
  heart: 'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.4 4.2 6.7-1.7 4.7-9.2 9.3-9.2 9.3z',
  bookmark: 'M6 3.75h12a.75.75 0 01.75.75v16.5L12 16.5 5.25 21V4.5A.75.75 0 016 3.75z',
  star: 'M12 3.5l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.85L6.65 20.1l1-6L3.3 9.9l6-.9L12 3.5z',
}
// Six dots, 60 degrees apart, 10px from the centre.
const DOTS = [[0, -10], [8.7, -5], [8.7, 5], [0, 10], [-8.7, 5], [-8.7, -5]] as const

export function IToggleButton({ pressed = false, onChange, label = '', icon = 'heart', count = null, loading = false, size, disabled, className, onClick, ...rest }: IToggleButtonProps) {
  const [state, setState] = useState({ pressed, on: pressed })
  if (state.pressed !== pressed) setState({ pressed, on: pressed })
  const on = state.pressed === pressed ? state.on : pressed

  // The burst belongs to a press by the visitor, so it is not played when the page sets the state.
  const [burst, setBurst] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const name = Object.hasOwn(PATHS, icon) ? icon : 'heart'
  const look = bemClasses(toggleButtonRecipe, { look: disabled ? 'off' : 'default', size, tone: icon === 'heart' ? 'danger' : 'primary', busy: loading })

  return (
    <button
      {...rest}
      type="button"
      className={cx(look.root, look.parts.button, className)}
      disabled={disabled}
      aria-pressed={on}
      aria-busy={loading ? true : undefined}
      data-burst={burst ? 'true' : 'false'}
      onClick={(event) => {
        onClick?.(event)
        if (loading) return
        const next = !on
        setState({ pressed, on: next })
        clearTimeout(timer.current)
        setBurst(next)
        if (next) timer.current = setTimeout(() => setBurst(false), 400)
        onChange?.(next)
      }}
    >
      <span className={look.parts.icon} aria-hidden="true" data-part="icon">
        <svg className={look.parts.glyph} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round">
          <path d={PATHS[name]} />
        </svg>
        {DOTS.map(([x, y]) => (
          <span key={`${x} ${y}`} className={look.parts.burst} style={{ '--dx': `${x}px`, '--dy': `${y}px` } as CSSProperties} data-part="burst" />
        ))}
      </span>
      <span className={look.parts.label} data-part="label">{label}</span>
      {count !== null && <span className={look.parts.count} data-part="count">{count}</span>}
    </button>
  )
}
