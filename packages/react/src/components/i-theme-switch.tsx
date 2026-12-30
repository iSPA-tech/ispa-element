'use client'

/*
 * What it does: Choose light, dark or the system theme, remembered in the browser; or one button that flips between light and dark.
 * Needs: @ispa-tech/element-css/theme-switch.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/theme-switch
 */
import { applyTheme, bemClasses, changeTheme, readTheme, resolveTheme, rovingKeys, themeSwitchRecipe, watchSystemTheme, watchTheme, type ThemeChoice } from '@ispa-tech/element-core'
import { useRef, useState, type HTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useBrowserLayoutEffect } from '../field'

export type { ThemeChoice }

export interface IThemeSwitchProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'children'> {
  /** `segmented` (Light, Dark, System) or `toggle` (one button for light and dark). */
  variant?: string
  /** The name of the group. */
  label?: string
  /** The person chose another theme. It is applied and remembered already. */
  onChange?: (choice: ThemeChoice) => void
}

const OPTIONS: Array<{ value: ThemeChoice; name: string }> = [{ value: 'light', name: 'Light' }, { value: 'dark', name: 'Dark' }, { value: 'system', name: 'System' }]
// Strokes for a box of 20 by 20.
const ICONS: Record<ThemeChoice, string> = {
  light: 'M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.06 1.06M14.24 14.24l1.06 1.06M4.7 15.3l1.06-1.06M14.24 5.76l1.06-1.06',
  dark: 'M17.25 11.5A7.25 7.25 0 118.5 2.75a5.75 5.75 0 008.75 8.75z',
  system: 'M3.5 3.5h13a1 1 0 011 1v8a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8a1 1 0 011-1zM7 17h6M10 13.5V17',
}

export function IThemeSwitch({ variant, label, onChange, className, ...rest }: IThemeSwitchProps) {
  const { t } = useIspaConfig()
  const root = useRef<HTMLElement>(null)
  // A server knows neither the stored choice nor the device, so the first drawing is the same for everyone and the real one follows before it is painted.
  const [{ choice, shown }, setState] = useState<{ choice: ThemeChoice; shown: 'light' | 'dark' }>({ choice: 'system', shown: 'light' })

  useBrowserLayoutEffect(() => {
    let now = readTheme()
    const show = (next: ThemeChoice) => setState({ choice: (now = next), shown: resolveTheme(next) })
    // The stored choice is shown, not applied: applying it before the first paint is the work of the page.
    show(now)
    // Every switch of the page, this one too, raises the event that this hears.
    const stopTheme = watchTheme(show)
    const stopSystem = watchSystemTheme(() => now === 'system' && applyTheme('system'))
    return () => {
      stopTheme()
      stopSystem()
    }
  }, [])

  function choose(next: ThemeChoice, from: Element) {
    const same = next === choice
    // A stored choice that the page never applied is applied by a press on it.
    if (same && (next === 'system' || document.documentElement.dataset.theme === next)) return
    // Before the theme: a view transition applies that a moment later.
    setState({ choice: next, shown: resolveTheme(next) })
    changeTheme(next, { from, reveal: from.closest('[data-motion="expressive"]') !== null })
    if (!same) onChange?.(next)
  }
  function move(event: KeyboardEvent<HTMLElement>, index: number) {
    const to = rovingKeys(event.nativeEvent, index, OPTIONS.length)
    if (to === null) return
    event.preventDefault()
    const button = root.current!.querySelectorAll<HTMLElement>('[role="radio"]')[to]!
    button.focus()
    choose(OPTIONS[to]!.value, button)
  }

  const toggle = variant === 'toggle'
  const { root: block, parts } = bemClasses(themeSwitchRecipe, { variant })
  const name = label || t('ispa.theme-switch.label', 'Theme')
  const text = (value: ThemeChoice, fallback: string) => t(`ispa.theme-switch.${value}`, fallback)
  const icon = (value: ThemeChoice) => (
    <svg className={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-part="icon">
      <path d={ICONS[value]} />
    </svg>
  )
  const shared = { ...rest, className: cx('i-theme-switch', block, className) }

  if (toggle)
    return (
      <button
        {...shared}
        ref={root as Ref<HTMLButtonElement>}
        type="button"
        aria-pressed={shown === 'dark'}
        aria-label={`${name}: ${text('dark', 'Dark')}`}
        onClick={(event) => {
          rest.onClick?.(event)
          choose(shown === 'dark' ? 'light' : 'dark', event.currentTarget)
        }}
      >
        {icon(shown)}
      </button>
    )
  return (
    <div {...shared} ref={root as Ref<HTMLDivElement>} role="radiogroup" aria-label={name}>
      {OPTIONS.map(({ value, name: fallback }, index) => (
        <button
          key={value}
          type="button"
          role="radio"
          className={parts.option}
          aria-checked={choice === value}
          aria-label={text(value, fallback)}
          title={text(value, fallback)}
          tabIndex={choice === value ? 0 : -1}
          data-part="option"
          onClick={(event) => choose(value, event.currentTarget)}
          onKeyDown={(event) => move(event, index)}
        >
          {icon(value)}
        </button>
      ))}
    </div>
  )
}
