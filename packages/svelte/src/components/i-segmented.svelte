<!--
  What it does: Switch between two to five options, made of native radios, with an indicator that slides to the chosen one.
  Docs: https://element.ispa.tech/components/segmented
-->
<script module lang="ts">
  export interface ISegmentedOption {
    label: string
    value: string | number
    disabled?: boolean
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/segmented.css'
  import { bemClasses, segmentedRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave, keepInStep, restored, type Tag } from '../behaviour.svelte.ts'

  /** Every other attribute goes to the group. */
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
    value?: string | number | null
    /** Two to five options. */
    options?: ISegmentedOption[]
    /** `sm` or `md`. */
    size?: string
    disabled?: boolean
    /** A form sends the chosen value under this name. One is made up when the page gives none. */
    name?: string
    onchange?: (value: string | number) => void
  }
  const id = $props.id()
  let { value = $bindable(), options = [], size, disabled, name = `ispa-segmented-${id}`, onchange, class: className, ...rest }: Props = $props()
  const look = $derived(bemClasses(segmentedRecipe, { size }))
  let tag = $state<Tag>()
  behave()
  const seen = keepInStep(() => tag, () => value, () => [options, size, disabled])

  function choose(next: string | number) {
    value = next
    seen()
    onchange?.(next)
  }
  restored(() => tag, () => {
    const chosen = tag!.querySelector<HTMLInputElement>('input:checked')?.value
    if (chosen !== undefined && chosen !== String(value)) value = options.find((option) => String(option.value) === chosen)?.value
  })
</script>

<!-- The tag puts its indicator before the labels: it is drawn again when the options change in number. -->
{#key options.length}
  <ispa-segmented role="radiogroup" {...rest} class={[look.root, className]} bind:this={tag}>
    {#each options as option (option.value)}
      <label class={look.parts.option}><input
          type="radio"
          class={look.parts.input}
          {name}
          value={option.value}
          checked={value !== undefined && value !== null && String(option.value) === String(value)}
          disabled={disabled || option.disabled}
          onchange={() => choose(option.value)}
        />{option.label}</label>
    {/each}
  </ispa-segmented>
{/key}
