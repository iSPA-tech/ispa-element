<!--
  What it does: A native radio with a look.
  Docs: https://element.ispa.tech/components/radio-group
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/radio.css'
  import { bemClasses, radioRecipe } from '@ispa-tech/element-core'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  /** `class` and `style` go to the label; every other attribute goes to the native radio. The children are the text beside the dot. */
  interface Props extends Omit<HTMLInputAttributes, 'type' | 'size'> {}
  let { checked = $bindable(), class: className, style, children, ...rest }: Props = $props()
  const look = bemClasses(radioRecipe)
  let input = $state<HTMLInputElement>()

  // Svelte has no `bind:checked` for a radio, and the radio that loses the choice gets no event: any change of its name is read.
  $effect(() => {
    const own = input!
    const read = (event: Event) => {
      const from = event.target
      if (from instanceof HTMLInputElement && from.type === 'radio' && from.name === own.name && from.form === own.form && checked !== own.checked) checked = own.checked
    }
    document.addEventListener('change', read)
    return () => document.removeEventListener('change', read)
  })
  restored(() => input, () => input!.checked !== Boolean(checked) && (checked = input!.checked))
</script>

<label class={[look.root, className]} {style}>
  <input {...rest} type="radio" class={look.parts.input} {checked} bind:this={input} />
  {#if children}<span class={look.parts.label}>{@render children()}</span>{/if}
</label>
