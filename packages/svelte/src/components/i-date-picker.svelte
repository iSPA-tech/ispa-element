<!--
  What it does: A date, a week, a month, a quarter, a year, or a date with a time.
  Docs: https://element.ispa.tech/components/date-picker
-->
<script lang="ts">
  import '../base.ts'
  // The script draws the panel: `pickerPanelRecipe`, `pickerCalendarRecipe`, `pickerCellRecipe`, and for a time `pickerTimeRecipe` and `pickerOptionRecipe`.
  import '@ispa-tech/element-css/picker.css'
  import '@ispa-tech/element-css/picker-panel.css'
  import '@ispa-tech/element-css/picker-calendar.css'
  import '@ispa-tech/element-css/picker-cell.css'
  import '@ispa-tech/element-css/picker-time.css'
  import '@ispa-tech/element-css/picker-option.css'
  import '@ispa-tech/element-css/date-picker.css'
  import { bemClasses, pickerRecipe, datePickerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { nativeDate, pickerTag, type PickerOptions } from '../picker.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to the input. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'type' | 'value' | 'onchange' | 'disabled' | 'placeholder' | 'aria-label'>, PickerOptions {
    /** The id of the tag, for a script of the page. The attribute `id` goes to the input. */
    rootId?: string
    value?: Date | null
    /** `date`, `week`, `month`, `quarter` or `year`. */
    picker?: 'date' | 'week' | 'month' | 'quarter' | 'year'
    showTime?: boolean
    /** 0 Sunday to 6 Saturday; the default comes from the locale. */
    weekStart?: number
    presets?: Array<{ label: string; value: Date }>
    /** Dates that cannot be chosen, beside those outside `min` and `max`. */
    disabledDate?: (date: Date) => boolean
    disabled?: boolean
    placeholder?: string
    'aria-label'?: string
    onchange?: (value: Date | null) => void
  }
  const id = $props.id()
  let {
    value = $bindable(), picker: kind = 'date', showTime, weekStart, presets, disabledDate, disabled, placeholder, 'aria-label': ariaLabel, list: given, size, status,
    allowClear, format, locale, onchange, ontexterror, class: className, style, rootId, ...rest
  }: Props = $props()
  const sizeName = $derived(recipeValue(pickerRecipe, 'size', size))
  const frame = $derived(
    bemClasses(pickerRecipe, { size: sizeName, height: `h-${sizeName}`, tone: status === 'error' ? 'default' : status, capped: !/(?:^|\s)max-w-/.test(String(className ?? '')) }),
  )
  const parts = $derived(frame.parts)
  // No browser has an input for a quarter or a year: the tag says which it is, and the input is a text field.
  const own = $derived(kind === 'quarter' || kind === 'year')
  const type = $derived(own ? 'text' : showTime ? 'datetime-local' : kind)
  const dates = $derived(nativeDate(own ? kind : type, rest.step))
  const sized = $derived(!(className || style))
  const list = $derived(given ?? (presets ? `${id}-presets` : undefined))
  behave()
  const picker = pickerTag(() => dates.write(value), () => [size, status, format, locale, weekStart, allowClear, type], () => ontexterror, () => disabledDate)

  restored(() => picker.el, () => {
    const text = picker.el!.querySelector<HTMLInputElement>('input:not([role="combobox"])')!.value
    if (text !== dates.write(value)) value = dates.read(text, value)
  })

  function take(text = '') {
    value = dates.read(text, value)
    picker.seen()
    onchange?.(value)
  }
</script>

<!-- The tag draws its field once: another kind of input draws the whole tag again. -->
{#key type}
<ispa-picker
  id={rootId}
  picker={own ? kind : undefined}
  class={[frame.root, bemClasses(datePickerRecipe, { sized }).root, className]}
  {style}
  clearable={allowClear ? '' : undefined}
  {format}
  {locale}
  week-start={weekStart}
  bind:this={picker.el}
>
  <span class={parts.field}>
    <input {...rest} class={parts.input} type={type} {placeholder} {disabled} {list} aria-label={ariaLabel} aria-invalid={status === 'error' ? 'true' : rest['aria-invalid']} bind:value={() => dates.write(value) || undefined, take} />
    <span class={parts.suffix}><svg class={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" /></svg></span>
  </span>
</ispa-picker>
{/key}
{#if presets}<datalist id={list}>{#each presets as one (one.label)}<option value={dates.write(one.value)}>{one.label}</option>{/each}</datalist>{/if}
