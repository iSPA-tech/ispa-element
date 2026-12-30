import { formatDate, parseDate, weekStartOf } from '@ispa-tech/element-core'
import { computed, onMounted, ref, useAttrs } from 'vue'
import { useIspaConfig } from '../config'
import { useFormField } from '../form-field'
import { forCallback, loadDayjs } from './date-value'

/** What the four pickers share: the page's attributes, the locale, the form item, and a ready flag for dayjs. */
export function usePickerBase(disabledDate: () => ((current: any) => boolean) | null) {
  const attrs = useAttrs()
  const config = useIspaConfig()
  const field = useFormField()
  const locale = computed(() => config.locale())
  const weekStart = computed(() => weekStartOf(locale.value))
  const t = (key: string, fallback: string) => config.t(key, fallback)
  // The panel waits for dayjs, so a `disabledDate` that calls dayjs methods never gets a plain Date.
  const ready = ref(false)
  onMounted(() => void loadDayjs().finally(() => (ready.value = true)))
  const rootAttrs = computed(() => ({ class: attrs.class as never, style: attrs.style as never }))
  const inputAttrs = computed(() => {
    const { class: _class, style: _style, ...rest } = attrs
    return { ...rest, 'aria-describedby': field.describedBy(rest['aria-describedby']) }
  })
  const blocked = (d: Date) => disabledDate()?.(forCallback(d)) === true
  /**
   * The date that a typed text names, or why it is not taken: a blocked date, or text that does not fit the format. What the format does not show,
   * the year of `D MMM` or the day of a time, comes from the value; without one it is of today.
   */
  function parse(raw: string, format: string, current: Date | null, key: 'datepicker' | 'timepicker' = 'datepicker'): Date | string {
    const date = parseDate(raw, format, current ?? undefined, locale.value)
    if (date) return blocked(date) ? t('ispa.datepicker.blocked', 'This date is not available') : date
    const today = new Date()
    const example = formatDate(today, format, locale.value)
    // A week shows and cannot be typed: no format to name.
    if (!parseDate(example, format, today, locale.value)) return t('ispa.datepicker.choose', 'Choose it in the calendar')
    // Nobody knows `MMM`: a format with a name is shown by an example.
    return t(`ispa.${key}.invalid`, 'Use the format {format}').replace('{format}', () => (/MMM/.test(format) ? example : format))
  }
  return { parse, config, field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked }
}
