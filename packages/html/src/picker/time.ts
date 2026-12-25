import { bemClasses, focusSoon, pickerOptionRecipe, pickerTimeRecipe } from '@ispa-tech/element-core'
import { draw, escapeText } from '../base.ts'

export interface TimeOptions {
  /** The columns come from the format: `HH:mm` has hours and minutes only, and an `A` adds AM and PM. */
  format: string
  /** The steps of the hours, minutes and seconds. */
  steps: [hour: number, minute: number, second: number]
  text: (key: string, fallback: string) => string
  change: (date: Date) => void
}

const range = (count: number, step: number, first = 0) => Array.from({ length: Math.ceil(count / step) }, (_, i) => first + i * step)
const pad = (n: number | string) => String(n).padStart(2, '0')

/** Hour, minute, second and AM/PM columns. Each is a listbox: up and down move inside one, left and right go to the next, Enter and Space choose. */
export function createTime({ format, steps, text, change }: TimeOptions) {
  // Text in [brackets] is literal in a format: it does not switch a column on.
  const tokens = format.replace(/\[[^\]]*\]/g, '')
  const twelve = /[Aa]/.test(tokens)
  const columns: Array<[name: string, label: string, options: Array<number | string>]> = []
  if (/[Hh]/.test(tokens)) columns.push(['hour', text('ispa.timepicker.hour', 'Hour'), twelve ? range(12, steps[0], 1) : range(24, steps[0])])
  if (/m/.test(tokens)) columns.push(['minute', text('ispa.timepicker.minute', 'Minute'), range(60, steps[1])])
  if (/s/.test(tokens)) columns.push(['second', text('ispa.timepicker.second', 'Second'), range(60, steps[2])])
  if (twelve) columns.push(['period', text('ispa.timepicker.period', 'AM or PM'), ['AM', 'PM']])

  const look = bemClasses(pickerTimeRecipe)
  const el = draw(
    `<div class="${look.root}">${columns
      .map(([name, label, options]) => `<div role="listbox" aria-label="${escapeText(label)}" data-column="${name}" class="${look.parts.column}">${options.map((option) => `<div role="option" data-value="${option}">${pad(option)}</div>`).join('')}</div>`)
      .join('')}</div>`,
  )
  const lists = [...el.children] as HTMLElement[]
  let value: Date | null = null

  /** Show a time; an empty one has nothing chosen. */
  function show(next: Date | null, focus = false): void {
    value = next
    for (const list of lists) {
      const h = next?.getHours() ?? 0
      const own = !next ? null : { hour: twelve ? h % 12 || 12 : h, minute: next.getMinutes(), second: next.getSeconds(), period: h < 12 ? 'AM' : 'PM' }[list.dataset.column!]
      const options = [...list.children] as HTMLElement[]
      const at = options.findIndex((option) => option.dataset.value === String(own))
      options.forEach((option, i) => {
        option.className = bemClasses(pickerOptionRecipe, { selected: i === at }).root
        option.setAttribute('aria-selected', String(i === at))
        // The tab stop of a column: the chosen option, or the first one when nothing is chosen or the value is between the steps.
        option.tabIndex = i === Math.max(0, at) ? 0 : -1
      })
      if (at >= 0) list.scrollTop = options[at]!.offsetTop - list.offsetTop - 4
    }
    if (focus) focusSoon(() => lists[0]?.querySelector<HTMLElement>('[tabindex="0"]'))
  }

  el.addEventListener('click', (event) => {
    const option = (event.target as Element).closest<HTMLElement>('[role="option"]')
    if (!option) return
    const next = value ? new Date(value) : new Date()
    if (!value) next.setHours(0, 0, 0, 0)
    const [column, chosen] = [option.parentElement!.dataset.column, option.dataset.value!]
    const pm = next.getHours() >= 12
    if (column === 'hour') next.setHours(twelve ? (Number(chosen) % 12) + (pm ? 12 : 0) : Number(chosen))
    else if (column === 'minute') next.setMinutes(Number(chosen))
    else if (column === 'second') next.setSeconds(Number(chosen))
    else next.setHours((next.getHours() % 12) + (chosen === 'PM' ? 12 : 0))
    change(next)
  })
  el.addEventListener('keydown', (event) => {
    const option = event.target as HTMLElement
    const list = option.parentElement!
    const beside = (step: number) => lists[lists.indexOf(list) + step]?.querySelector<HTMLElement>('[tabindex="0"]')
    const keys: Record<string, () => Element | null | undefined> = {
      ArrowDown: () => option.nextElementSibling, ArrowUp: () => option.previousElementSibling, Home: () => list.firstElementChild, End: () => list.lastElementChild,
      ArrowRight: () => beside(1), ArrowLeft: () => beside(-1),
    }
    if (event.key === 'Enter' || event.key === ' ') option.click()
    else if (keys[event.key]) (keys[event.key]!() as HTMLElement | null)?.focus()
    else return
    event.preventDefault()
  })
  return { el, show }
}
