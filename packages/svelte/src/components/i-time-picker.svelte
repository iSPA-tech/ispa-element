<!--
  What it does: A time of the day.
  Docs: https://element.ispa.tech/components/time-picker
-->
<script lang="ts">
  import '../base.ts'
  // The script draws the panel: `pickerPanelRecipe`, `pickerTimeRecipe`, `pickerOptionRecipe`, and the buttons of `datePickerRecipe`.
  import '@ispa-tech/element-css/picker.css'
  import '@ispa-tech/element-css/picker-panel.css'
  import '@ispa-tech/element-css/picker-time.css'
  import '@ispa-tech/element-css/picker-option.css'
  import '@ispa-tech/element-css/date-picker.css'
  import '@ispa-tech/element-css/time-picker.css'
  import { bemClasses, pickerRecipe, timePickerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { nativeDate, pickerTag, type PickerOptions } from '../picker.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to the input. `step` is in seconds. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'type' | 'value' | 'onchange' | 'disabled' | 'placeholder' | 'aria-label'>, PickerOptions {
    /** The id of the tag, for a script of the page. The attribute `id` goes to the input. */
    rootId?: string
    /** Only the time of day counts. */
    value?: Date | null
    disabled?: boolean
    placeholder?: string
    'aria-label'?: string
    onchange?: (value: Date | null) => void
  }
  let { value = $bindable(), disabled, placeholder, 'aria-label': ariaLabel, list, size, status, allowClear, format, locale, onchange, ontexterror, class: className, style, rootId, ...rest }: Props = $props()
  const sizeName = $derived(recipeValue(pickerRecipe, 'size', size))
  const frame = $derived(
    bemClasses(pickerRecipe, { size: sizeName, height: `h-${sizeName}`, tone: status === 'error' ? 'default' : status, capped: !/(?:^|\s)max-w-/.test(String(className ?? '')) }),
  )
  const parts = $derived(frame.parts)
  const dates = $derived(nativeDate('time', rest.step))
  const sized = $derived(!(className || style))
  behave()
  const picker = pickerTag(() => dates.write(value), () => [size, status, format, locale, allowClear], () => ontexterror)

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

<ispa-picker
  id={rootId}
  class={[frame.root, bemClasses(timePickerRecipe, { sized }).root, className]}
  {style}
  clearable={allowClear ? '' : undefined}
  {format}
  {locale}
  bind:this={picker.el}
>
  <span class={parts.field}>
    <input {...rest} class={parts.input} type="time" {placeholder} {disabled} {list} aria-label={ariaLabel} aria-invalid={status === 'error' ? 'true' : rest['aria-invalid']} bind:value={() => dates.write(value) || undefined, take} />
    <span class={parts.suffix}><svg class={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.25" /><path d="M10 5.5V10l3 2" /></svg></span>
  </span>
</ispa-picker>
