<!--
  What it does: Two dates, or two dates with a time, as a start and an end.
  Docs: https://element.ispa.tech/components/range-picker
-->
<script lang="ts">
  import '../base.ts'
  // The script draws the panel: `pickerPanelRecipe`, `pickerCalendarRecipe`, `pickerCellRecipe`, `datePickerRecipe`, and for a time `pickerTimeRecipe` and `pickerOptionRecipe`.
  import '@ispa-tech/element-css/picker.css'
  import '@ispa-tech/element-css/picker-panel.css'
  import '@ispa-tech/element-css/picker-calendar.css'
  import '@ispa-tech/element-css/picker-cell.css'
  import '@ispa-tech/element-css/picker-time.css'
  import '@ispa-tech/element-css/picker-option.css'
  import '@ispa-tech/element-css/date-picker.css'
  import '@ispa-tech/element-css/range-picker.css'
  import { bemClasses, pickerRecipe, rangePickerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { nativeDate, pickerTag, type PickerOptions } from '../picker.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to both inputs, `id` and `list` to the first. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'type' | 'value' | 'onchange' | 'disabled' | 'placeholder' | 'aria-label'>, PickerOptions {
    /** The id of the tag, for a script of the page. The attribute `id` goes to the input. */
    rootId?: string
    /** The start and the end. */
    value?: [Date | null, Date | null] | null
    picker?: 'date' | 'week' | 'month'
    showTime?: boolean
    /** 0 Sunday to 6 Saturday; the default comes from the locale. */
    weekStart?: number
    presets?: Array<{ label: string; value: [Date, Date] }>
    /** Dates that cannot be chosen, beside those outside `min` and `max`. */
    disabledDate?: (date: Date) => boolean
    /** Both ends, or one of them. */
    disabled?: boolean | [boolean, boolean]
    placeholder?: [string, string]
    /** The names of the two inputs. */
    'aria-label'?: [string, string]
    onchange?: (value: [Date | null, Date | null] | null) => void
  }
  const uid = $props.id()
  let {
    value = $bindable(), picker: kind = 'date', showTime, weekStart, presets, disabledDate, disabled, placeholder, 'aria-label': labels, id, list: given, size, status,
    allowClear, format, locale, onchange, ontexterror, class: className, style, rootId, ...rest
  }: Props = $props()
  const sizeName = $derived(recipeValue(pickerRecipe, 'size', size))
  const frame = $derived(
    bemClasses(pickerRecipe, { size: sizeName, height: `h-${sizeName}`, tone: status === 'error' ? 'default' : status, capped: !/(?:^|\s)max-w-/.test(String(className ?? '')) }),
  )
  const parts = $derived(frame.parts)
  const type = $derived(showTime ? 'datetime-local' : kind)
  const dates = $derived(nativeDate(type, rest.step))
  const list = $derived(given ?? (presets ? `${uid}-presets` : undefined))
  const text = getTexts()
  const names = $derived(labels ?? [text('ispa.rangepicker.start', 'Start date'), text('ispa.rangepicker.end', 'End date')])
  const look = $derived(bemClasses(rangePickerRecipe, { sized: !(className || style) }))
  const own = $derived(look.parts)
  behave()
  const picker = pickerTag(() => `${dates.write(value?.[0])}/${dates.write(value?.[1])}`, () => [size, status, format, locale, allowClear, weekStart], () => ontexterror, () => disabledDate)

  function put(end: 0 | 1, written: string) {
    const next: [Date | null, Date | null] = [value?.[0] ?? null, value?.[1] ?? null]
    next[end] = dates.read(written, next[end])
    value = next[0] || next[1] ? next : null
  }
  restored(() => picker.el, () => value, (changed) => {
    picker.el!.querySelectorAll<HTMLInputElement>('input:not([role="combobox"])').forEach((input, i) => changed.includes(input) && put(i as 0 | 1, input.value))
  })

  function take(end: 0 | 1, written = '') {
    put(end, written)
    picker.seen()
    onchange?.(value ?? null)
  }
</script>

<!-- The tag draws its fields once: another kind of input draws the whole tag again. -->
{#key type}
<ispa-picker
  id={rootId}
  class={[frame.root, look.root, className]}
  {style}
  clearable={allowClear ? '' : undefined}
  {format}
  {locale}
  week-start={weekStart}
  bind:this={picker.el}
>
  <span class={parts.field}>
    <input
      {...rest}
      class={parts.input}
      type={type}
      id={id}
      list={list}
      placeholder={placeholder?.[0]}
      disabled={Array.isArray(disabled) ? disabled[0] : disabled}
      aria-label={names[0]}
      aria-invalid={status === 'error' ? 'true' : rest['aria-invalid']}
      bind:value={() => dates.write(value?.[0]) || undefined, (text) => take(0, text)}
    />
    <span class={own.separator} aria-hidden="true"><svg class={own.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h14M12 5l5 5-5 5" /></svg></span>
    <input
      {...rest}
      class={parts.input}
      type={type}
      id={undefined}
      list={undefined}
      placeholder={placeholder?.[1]}
      disabled={Array.isArray(disabled) ? disabled[1] : disabled}
      aria-label={names[1]}
      aria-invalid={status === 'error' ? 'true' : rest['aria-invalid']}
      bind:value={() => dates.write(value?.[1]) || undefined, (text) => take(1, text)}
    />
    <span class={parts.suffix}><svg class={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" /></svg></span>
  </span>
</ispa-picker>
{/key}
{#if presets}<datalist id={list}>{#each presets as one (one.label)}<option value={`${dates.write(one.value[0])}/${dates.write(one.value[1])}`}>{one.label}</option>{/each}</datalist>{/if}
