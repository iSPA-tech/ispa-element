<!--
  What it does: Two times of the day, as a start and an end.
  Docs: https://element.ispa.tech/components/time-range-picker
-->
<script lang="ts">
  import '../base.ts'
  // The script draws the panel: `pickerPanelRecipe`, `pickerTimeRecipe`, `pickerOptionRecipe`, and the buttons of `datePickerRecipe`.
  import '@ispa-tech/element-css/picker.css'
  import '@ispa-tech/element-css/picker-panel.css'
  import '@ispa-tech/element-css/picker-time.css'
  import '@ispa-tech/element-css/picker-option.css'
  import '@ispa-tech/element-css/date-picker.css'
  import '@ispa-tech/element-css/time-range-picker.css'
  import { bemClasses, pickerRecipe, timeRangePickerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { nativeDate, pickerTag, type PickerOptions } from '../picker.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to both inputs, `id` and `list` to the first. `step` is in seconds. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'type' | 'value' | 'onchange' | 'disabled' | 'placeholder' | 'aria-label'>, PickerOptions {
    /** The id of the tag, for a script of the page. The attribute `id` goes to the input. */
    rootId?: string
    /** The start and the end. */
    value?: [Date | null, Date | null] | null
    /** Both ends, or one of them. */
    disabled?: boolean | [boolean, boolean]
    placeholder?: [string, string]
    /** The names of the two inputs. */
    'aria-label'?: [string, string]
    onchange?: (value: [Date | null, Date | null] | null) => void
    /** An end before the start: `true` swaps the two and says "Swapped"; `false` refuses the pair and says why. Left out, the two swap without a word. */
    autoSwap?: boolean
    /** Keep an end before the start as entered and say "Next day". Wins over `autoSwap`. */
    allowOvernight?: boolean
  }
  let { value = $bindable(), disabled, placeholder, 'aria-label': labels, id, list, size, status, allowClear, format, locale, onchange, ontexterror, autoSwap, allowOvernight, class: className, style, rootId, ...rest }: Props = $props()
  const sizeName = $derived(recipeValue(pickerRecipe, 'size', size))
  const frame = $derived(
    bemClasses(pickerRecipe, { size: sizeName, height: `${autoSwap === false && !allowOvernight ? 'noted' : 'h'}-${sizeName}`, tone: status === 'error' ? 'default' : status, capped: !/(?:^|\s)max-w-/.test(String(className ?? '')) }),
  )
  const parts = $derived(frame.parts)
  const type = 'time'
  const dates = $derived(nativeDate(type, rest.step))
  const text = getTexts()
  const names = $derived(labels ?? [text('ispa.timepicker.start', 'Start time'), text('ispa.timepicker.end', 'End time')])
  const look = $derived(bemClasses(timeRangePickerRecipe, { sized: !(className || style) }))
  const own = $derived(look.parts)
  behave()
  const picker = pickerTag(() => `${dates.write(value?.[0])}/${dates.write(value?.[1])}`, () => [size, status, format, locale, allowClear], () => ontexterror)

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

<ispa-picker
  id={rootId}
  class={[frame.root, look.root, className]}
  {style}
  clearable={allowClear ? '' : undefined}
  {format}
  {locale}
  auto-swap={autoSwap === undefined ? undefined : String(autoSwap)}
  allow-overnight={allowOvernight ? '' : undefined}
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
    <span class={parts.suffix}><svg class={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.25" /><path d="M10 5.5V10l3 2" /></svg></span>
  </span>
</ispa-picker>
