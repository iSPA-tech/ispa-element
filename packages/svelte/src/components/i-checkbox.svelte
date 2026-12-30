<!--
  What it does: A native checkbox with a look.
  Docs: https://element.ispa.tech/components/checkbox
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/checkbox.css'
  import { bemClasses, checkboxRecipe } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  /** `class` and `style` go to the label; every other attribute goes to the native checkbox. The children are the text beside the box. */
  interface Props extends Omit<HTMLInputAttributes, 'type' | 'size'> {
    /** Some, not all, of what the box stands for is chosen. */
    indeterminate?: boolean
  }
  let { checked = $bindable(), indeterminate = $bindable(false), class: className, style, children, ...rest }: Props = $props()
  const look = bemClasses(checkboxRecipe)
  const parts = look.parts
  let input = $state<HTMLInputElement>()
  restored(() => input, () => input!.checked !== Boolean(checked) && (checked = input!.checked))
</script>

<label class={[look.root, className]} {style}>
  <span class={parts.box}>
    <input aria-checked={indeterminate ? 'mixed' : undefined} {...rest} type="checkbox" class={parts.input} bind:this={input} bind:checked bind:indeterminate />
    <svg class={parts.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class={parts['tick-path']} d="M4 8.5l2.5 2.5L12 5.5" /></svg>
    <svg class={parts.bar} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 8h7" /></svg>
  </span>
  {#if children}<span class={parts.label}>{@render children()}</span>{/if}
</label>
