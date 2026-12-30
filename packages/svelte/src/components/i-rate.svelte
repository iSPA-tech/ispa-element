<!--
  What it does: Row of stars that shows a score, or lets a person give one with native radios, in whole or half steps.
  Docs: https://element.ispa.tech/components/rate
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/rate.css'
  import { bemClasses, rateRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  /** Every other attribute goes to the row of stars. */
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'onchange'> {
    value?: number
    count?: number
    allowHalf?: boolean
    /** The same score again clears it. */
    allowClear?: boolean
    /** Shows the score as an image with a name. */
    disabled?: boolean
    /** A form sends the score under this name. One is made up when the page gives none. */
    name?: string
    required?: boolean
    onchange?: (value: number) => void
  }
  const id = $props.id()
  let { value = $bindable(), count = 5, allowHalf = false, allowClear = true, disabled = false, name = `ispa-rate-${id}`, required, onchange, class: className, ...rest }: Props = $props()
  const text = getTexts()
  const label = (score: number) => text('ispa.rate.value', '{value} of {count} stars').replace('{value}', String(score)).replace('{count}', String(count))
  const look = $derived(bemClasses(rateRecipe, { fill: false, live: !disabled }))
  const score = $derived(value ?? 0)
  // With radios the style sheet fills the stars; a score that is only shown is filled here.
  const fill = (n: number) => (!disabled ? 'none' : score >= n ? 'full' : allowHalf && score >= n - 0.5 ? 'half-star' : 'none')

  const stars = $derived(Array.from({ length: Math.max(0, count) }, (_, i) => ({ n: i + 1, parts: bemClasses(rateRecipe, { fill: fill(i + 1), live: !disabled }).parts })))

  function clear(own: number) {
    if (!allowClear || own !== value) return
    value = 0
    onchange?.(0)
  }
  let root = $state<HTMLElement>()
  restored(() => root, () => {
    const chosen = root!.querySelector<HTMLInputElement>('input:checked')
    if (chosen && Number(chosen.value) !== value) value = Number(chosen.value)
  })
</script>

{#snippet radio(own: number)}
  <input type="radio" class={look.parts.input} {name} value={own} {required} aria-label={label(own)} bind:group={value} onclick={() => clear(own)} onchange={() => onchange?.(own)} />
{/snippet}

<span {...disabled ? { role: 'img', 'aria-label': label(score) } : { role: 'radiogroup' }} {...rest} class={[look.root, className]} bind:this={root}>
  {#each stars as { n, parts } (n)}
    <svelte:element this={disabled || allowHalf ? 'span' : 'label'} class={parts.star}>
      {#if !disabled && !allowHalf}{@render radio(n)}{/if}
      <svg class={look.parts.back} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z" /></svg>
      <span class={parts.fill}><svg class={look.parts.front} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z" /></svg></span>
      {#if !disabled && allowHalf}
        <label class={look.parts.half}>{@render radio(n - 0.5)}</label>
        <label class={look.parts.whole}>{@render radio(n)}</label>
      {/if}
    </svelte:element>
  {/each}
</span>
