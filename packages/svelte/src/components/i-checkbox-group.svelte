<!--
  What it does: Checkboxes that share one name.
  Docs: https://element.ispa.tech/components/checkbox
-->
<script module lang="ts">
  export interface ICheckboxOption {
    value: string | number
    label?: string
    disabled?: boolean
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/checkbox.css'
  import '@ispa-tech/element-css/checkbox-group.css'
  import { bemClasses, checkboxGroupRecipe, checkboxRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  /** Every other attribute goes to the group. */
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
    options: ICheckboxOption[]
    /** The chosen values, in the order they were chosen. */
    value?: Array<string | number>
    name?: string
    disabled?: boolean
    onchange?: (value: Array<string | number>) => void
  }
  let { options, value = $bindable(), name, disabled, onchange, class: className, ...rest }: Props = $props()
  const look = bemClasses(checkboxGroupRecipe)
  const box = bemClasses(checkboxRecipe)
  const parts = box.parts
  let chosen = $derived(value ?? [])

  function change() {
    value = chosen
    onchange?.(chosen)
  }
  let root = $state<HTMLDivElement>()
  restored(() => root, () => value, (changed) => {
    const own = (input: HTMLInputElement) => options.find((option) => String(option.value) === input.value)!.value
    value = changed.reduce((now, input) => (input.checked ? [...now, own(input)] : now.filter((one) => String(one) !== input.value)), chosen)
  })
</script>

<div role="group" {...rest} class={[look.root, className]} bind:this={root}>
  {#each options as option (option.value)}
    <label class={box.root}>
      <span class={parts.box}>
        <input type="checkbox" class={parts.input} {name} value={option.value} disabled={disabled || option.disabled} bind:group={chosen} onchange={change} />
        <svg class={parts.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class={parts['tick-path']} d="M4 8.5l2.5 2.5L12 5.5" /></svg>
        <svg class={parts.bar} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 8h7" /></svg>
      </span>
      <span class={parts.label}>{option.label ?? String(option.value)}</span>
    </label>
  {/each}
</div>
