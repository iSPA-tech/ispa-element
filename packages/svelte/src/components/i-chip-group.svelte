<!--
  What it does: A set of pills to pick one value or several, made of native radios or checkboxes.
  Docs: https://element.ispa.tech/components/chip-group
-->
<script module lang="ts">
  export interface IChipOption {
    value: string | number
    label: string
    count?: number
    disabled?: boolean
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/chip-group.css'
  import '@ispa-tech/element-css/chip-group-item.css'
  import { bemClasses, chipGroupItemRecipe, chipGroupRecipe } from '@ispa-tech/element-core'
  import type { HTMLFieldsetAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  type Value = string | number
  /** Every other attribute goes to the fieldset. */
  interface Props extends Omit<HTMLFieldsetAttributes, 'onchange' | 'name'> {
    /** The chosen value, or the list of chosen values when `multiple`. */
    value?: Value | Value[] | null
    options?: IChipOption[]
    /** Checkboxes and a list value instead of radios and one value. */
    multiple?: boolean
    /** The form field name; `name[]` in multiple mode. */
    name?: string
    /** The name of the group. */
    label: string
    /** Keep the label for screen readers only. */
    hideLabel?: boolean
    /** `base` or `sm`. */
    size?: string
    /** `false` keeps one row that scrolls sideways. */
    wrap?: boolean
    onchange?: (value: Value | Value[]) => void
  }
  const id = $props.id()
  let { value = $bindable(), options = [], multiple = false, name, label, hideLabel, size, wrap = true, onchange, class: className, ...rest }: Props = $props()
  const inputName = $derived(multiple ? (name ? `${name}[]` : undefined) : name || `ispa-chip-${id}`)
  const look = $derived(bemClasses(chipGroupRecipe, { size, rows: wrap ? 'wrap' : 'scroll', 'label-hidden': hideLabel }))
  const item = $derived(bemClasses(chipGroupItemRecipe, { size }))
  let chosen = $derived(Array.isArray(value) ? value : [])
  // Chosen values without a chip, because their option is not loaded yet. They stay in the value, and a form posts them.
  // Read from `value`: `bind:group` leaves only the values of its boxes in `chosen`.
  const others = $derived(multiple && Array.isArray(value) ? value.filter((own) => !options.some((option) => String(option.value) === String(own))) : [])

  // The order of the options, whatever order the chips were chosen in, after the values without a chip.
  const list = (own: Value[]) => [...others, ...options.map((option) => option.value).filter((one) => own.includes(one))]
  function many() {
    value = list(chosen)
    onchange?.(value)
  }
  let root = $state<HTMLFieldSetElement>()
  restored(() => root, () => {
    const boxes = root!.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')
    const on = options.map((option) => option.value).filter((_, i) => boxes[i]?.checked)
    const now = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
    if (on.length + others.length === now.length && on.every((own) => now.some((one) => String(one) === String(own)))) return
    value = multiple ? list(on) : on[0]
  })
</script>

{#snippet face(option: IChipOption)}
  <span class={item.parts.face}>
    <svg class={item.parts.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
    <span class={item.parts.label}>{option.label}</span>
    {#if option.count !== undefined}<span class={item.parts.count}>{`(${option.count})`}</span>{/if}
  </span>
{/snippet}

<fieldset {...rest} class={[look.root, className]} bind:this={root}>
  <legend class={look.parts.legend}>{label}</legend>
  {#if name}{#each others as own}<input type="hidden" name={inputName} value={own} />{/each}{/if}
  <div class={look.parts.list}>
    {#each options as option (option.value)}
      <label class={item.root}>
        {#if multiple}
          <input type="checkbox" class={item.parts.input} name={inputName} value={option.value} disabled={option.disabled} bind:group={chosen} onchange={many} />
        {:else}
          <input type="radio" class={item.parts.input} name={inputName} value={option.value} disabled={option.disabled} bind:group={value} onchange={() => onchange?.(option.value)} />
        {/if}
        {@render face(option)}
      </label>
    {/each}
  </div>
</fieldset>
