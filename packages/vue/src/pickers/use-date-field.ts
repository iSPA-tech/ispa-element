import { readPickerText, weekStartOf } from '@ispa-tech/element-core'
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
  /** The date that a typed text names, or why it is not taken. What the format does not show comes from the value. */
  const parse = (raw: string, format: string, current: Date | null, kind: 'datepicker' | 'timepicker' = 'datepicker', inputFormats?: readonly string[]): Date | string =>
    readPickerText(raw, { format, inputFormats, kind, current, locale: locale.value, blocked, text: t })
  return { parse, config, field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked }
}
