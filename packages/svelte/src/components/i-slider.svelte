<!--
  What it does: Handle on a rail that chooses a number, made of a native range.
  Docs: https://element.ispa.tech/components/slider
-->
<script lang="ts">
  import '../base.ts'
  // The script puts the classes of `sliderRecipe` on the tag and draws the rail and the handle.
  import '@ispa-tech/element-css/slider.css'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, keepInStep, restored, type Tag } from '../behaviour.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to the native range. */
  interface Props extends Omit<HTMLInputAttributes, 'type' | 'size' | 'value'> {
    value?: number | string
  }
  let { value = $bindable(), class: className, style, ...rest }: Props = $props()
  let tag = $state<Tag>()
  behave()
  const seen = keepInStep(() => tag, () => value, () => [rest.min, rest.max, rest.step, rest.disabled])
  let input = $state<HTMLInputElement>()
  restored(() => input, () => value !== undefined && input!.value !== String(value) && (value = input!.valueAsNumber))
</script>

<ispa-slider class={className} {style} bind:this={tag}>
  <input {...rest} type="range" bind:this={input} bind:value={() => value, (next) => { value = next; seen() }} />
</ispa-slider>
