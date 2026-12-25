'use client'

// Hour, minute, second and AM/PM columns. Each column is a listbox; the arrow keys up and down move inside one, left and
// right go to the next column, Enter and Space choose. The panel owns no value: it reports a new `Date`.
import { bemClasses, pickerOptionRecipe, pickerTimeRecipe } from '@ispa-tech/element-core'
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { useIspaConfig } from '../config'
import { focusSoon } from './focus'

export interface TimePanelProps {
  value: Date | null
  /** The columns come from the format: `HH:mm` has hours and minutes only. */
  format: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  /** Each new number above 0 moves the focus into the first column. */
  focusRequest?: number
  onChange: (date: Date) => void
}

const range = (count: number, step: number, first = 0) => Array.from({ length: Math.ceil(count / Math.max(1, step)) }, (_, i) => first + i * Math.max(1, step))
const pad = (n: number) => String(n).padStart(2, '0')
const stopOf = (column: Element) => column.querySelector<HTMLElement>('[role="option"][tabindex="0"]')

export function TimePanel({ value, format, use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, focusRequest = 0, onChange }: TimePanelProps) {
  const config = useIspaConfig()
  const t = (key: string, fallback: string) => config.t(`ispa.timepicker.${key}`, fallback)
  const root = useRef<HTMLDivElement>(null)
  const look = bemClasses(pickerTimeRecipe)

  // Text in [brackets] is literal in a format: it does not switch a column on.
  const tokens = format.replace(/\[[^\]]*\]/g, '')
  const twelve = use12Hours || /[Aa]/.test(tokens)
  const today = new Date()
  const current = value ?? new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const h = current.getHours()
  const pm = h >= 12
  const columns: Array<{ name: string; label: string; options: Array<{ value: number | string; text: string }>; selected: number | string | null }> = []
  const numbers = (values: number[]) => values.map((v) => ({ value: v, text: pad(v) }))
  if (/[Hh]/.test(tokens)) columns.push({ name: 'hour', label: t('hour', 'Hour'), options: numbers(twelve ? range(12, hourStep, 1) : range(24, hourStep)), selected: value ? (twelve ? h % 12 || 12 : h) : null })
  if (/m/.test(tokens)) columns.push({ name: 'minute', label: t('minute', 'Minute'), options: numbers(range(60, minuteStep)), selected: value ? current.getMinutes() : null })
  if (/s/.test(tokens)) columns.push({ name: 'second', label: t('second', 'Second'), options: numbers(range(60, secondStep)), selected: value ? current.getSeconds() : null })
  if (twelve) columns.push({ name: 'period', label: t('period', 'AM or PM'), options: ['AM', 'PM'].map((v) => ({ value: v, text: v })), selected: value ? (pm ? 'PM' : 'AM') : null })

  function choose(name: string, chosen: number | string) {
    let hour = h
    let minute = current.getMinutes()
    let second = current.getSeconds()
    if (name === 'hour') hour = twelve ? (Number(chosen) % 12) + (pm ? 12 : 0) : Number(chosen)
    else if (name === 'minute') minute = Number(chosen)
    else if (name === 'second') second = Number(chosen)
    else hour = (hour % 12) + (chosen === 'PM' ? 12 : 0)
    onChange(new Date(current.getFullYear(), current.getMonth(), current.getDate(), hour, minute, second))
  }

  function onKeyDown(event: KeyboardEvent) {
    const option = (event.target as HTMLElement).closest<HTMLElement>('[role="option"]')
    const column = option?.parentElement
    if (!option || !column) return
    const list = [...column.querySelectorAll<HTMLElement>('[role="option"]')]
    const i = list.indexOf(option)
    let to: HTMLElement | null | undefined
    switch (event.key) {
      case 'ArrowDown': to = list[Math.min(i + 1, list.length - 1)]; break
      case 'ArrowUp': to = list[Math.max(i - 1, 0)]; break
      case 'Home': to = list[0]; break
      case 'End': to = list[list.length - 1]; break
      case 'ArrowRight':
      case 'ArrowLeft': {
        const all = [...(root.current?.querySelectorAll('[role="listbox"]') ?? [])]
        const next = all[all.indexOf(column) + (event.key === 'ArrowRight' ? 1 : -1)]
        to = next && stopOf(next)
        break
      }
      case 'Enter':
      case ' ':
        event.preventDefault()
        option.click()
        return
      default:
        return
    }
    event.preventDefault()
    to?.focus()
  }

  useLayoutEffect(() => {
    if (!focusRequest) return
    focusSoon(() => {
      const column = root.current?.querySelector('[role="listbox"]')
      return column ? stopOf(column) : null
    })
  }, [focusRequest])

  // Bring the chosen option of every column into view.
  const time = value?.getTime()
  useLayoutEffect(() => {
    for (const column of root.current?.querySelectorAll<HTMLElement>('[role="listbox"]') ?? []) {
      const chosen = column.querySelector<HTMLElement>('[aria-selected="true"]')
      if (chosen) column.scrollTop = chosen.offsetTop - column.offsetTop - 4
    }
  }, [time])

  return (
    <div ref={root} className={look.root} data-part="time" onKeyDown={onKeyDown}>
      {columns.map((column) => {
        // The tab stop of a column: the chosen option, or the first one when nothing is chosen or the value is between the steps.
        const stop = Math.max(0, column.options.findIndex((o) => o.value === column.selected))
        return (
          <div key={column.name} role="listbox" aria-label={column.label} data-column={column.name} className={look.parts.column}>
            {column.options.map((option, i) => (
              <div
                key={option.value}
                role="option"
                className={bemClasses(pickerOptionRecipe, { selected: column.selected === option.value }).root}
                data-value={option.value}
                tabIndex={i === stop ? 0 : -1}
                aria-selected={column.selected === option.value}
                onClick={() => choose(column.name, option.value)}
              >
                {option.text}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
