// What the four pickers share: the dates as the native inputs write them, and the tag `<ispa-picker>`.
import { addDays, formatDate, parseDate } from '@ispa-tech/element-core'
import { untrack } from 'svelte'
import { keepInStep, type Tag } from './behaviour.svelte.ts'

/** How each kind writes its value: what a native input of that type has. */
const VALUE: Record<string, string> = {
  date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY', time: 'HH:mm', 'datetime-local': 'YYYY-MM-DD[T]HH:mm',
}

export interface PickerOptions {
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** `error` or `warning`. */
  status?: string
  allowClear?: boolean
  /** What the field shows, for example `DD/MM/YYYY`. */
  format?: string
  locale?: string
  /** Why the typed text or the choice was not taken, as the field says it, and an empty string when that ends. For a page that sends without a form. */
  ontexterror?: (message: string) => void
}

/** The text of a native input for a date, and back. `previous` gives what the text does not say, such as the day of a time. */
export function nativeDate(kind: string, step: unknown) {
  const format = VALUE[kind]! + ((kind === 'time' || kind === 'datetime-local') && Number(step) > 0 && Number(step) < 60 ? ':ss' : '')
  return {
    write: (date: Date | null | undefined) => (date ? formatDate(date, format) : ''),
    read: (text: string, previous?: Date | null): Date | null => {
      if (kind !== 'week') return parseDate(text, format, previous ?? undefined)
      const [, year, week] = /^(\d{4})-W(\d{2})$/.exec(text) ?? []
      if (!year) return null
      // The fourth of January is always in the first week.
      const fourth = new Date(Number(year), 0, 4)
      return addDays(fourth, (Number(week) - 1) * 7 - ((fourth.getDay() + 6) % 7))
    },
  }
}

/** Call it while the component starts. `value` is what the inputs hold, `markup` what the tag reads when it starts. */
export function pickerTag(value: () => unknown, markup: () => unknown, ontexterror: () => PickerOptions['ontexterror'], disabledDate?: () => ((date: Date) => boolean) | undefined) {
  let tag = $state<Tag & { disabledDate?: ((date: Date) => boolean) | null }>()
  const seen = keepInStep(() => tag, value, markup)
  $effect(() => {
    const el = tag
    const tell = (event: Event) => untrack(ontexterror)?.((event as CustomEvent<string>).detail)
    el?.addEventListener('ispa:text-error', tell)
    return () => el?.removeEventListener('ispa:text-error', tell)
  })
  if (disabledDate)
    $effect(() => {
      const blocked = disabledDate()
      const el = tag
      // The class sets the property when the tag is made: it is set after that.
      if (el) void customElements.whenDefined('ispa-picker').then(() => (el.disabledDate = blocked ?? null))
    })
  return {
    seen,
    get el() {
      return tag
    },
    set el(el) {
      tag = el
    },
  }
}
