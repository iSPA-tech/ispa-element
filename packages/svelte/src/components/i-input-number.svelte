<!--
  What it does: Number field with limits, a step and buttons.
  Docs: https://element.ispa.tech/components/input-number
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/input-number.css'
  import { bemClasses, inputNumberRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { behave, restored } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  /** `class` and `style` go to the root; every other attribute goes to the input. */
  interface Props extends Omit<HTMLInputAttributes, 'size' | 'value' | 'type'> {
    value?: number | null
    /** `xs`, `sm`, `base`, `md` or `lg`. */
    size?: string
    /** `error` or `warning`. */
    status?: string
    /** The up and down buttons. */
    controls?: boolean
    /** `stepper` is a row of a minus button, the field and a plus button. */
    look?: 'default' | 'stepper'
    /** Attached outside the field. */
    addonBefore?: string | Snippet
    addonAfter?: string | Snippet
  }
  let { value = $bindable(), size, status, controls = true, look = 'default', addonBefore, addonAfter, class: className, style, ...rest }: Props = $props()
  const text = getTexts()
  const stepper = $derived(look === 'stepper')
  const sized = $derived(!(className || style))
  const classes = $derived(
    bemClasses(inputNumberRecipe, {
      size, tone: status === 'error' ? 'default' : status, look: stepper ? 'stepper' : 'plain', sized: sized && !stepper, 'sized-stepper': sized && stepper,
      'joined-before': Boolean(addonBefore), 'joined-after': Boolean(addonAfter),
    }),
  )
  const parts = $derived(classes.parts)
  const locked = $derived(Boolean(rest.disabled || rest.readonly))
  behave()
  let input = $state<HTMLInputElement>()
  restored(() => input, () => input!.value !== String(value ?? '') && (value = input!.value === '' ? null : input!.valueAsNumber))
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<span class={[classes.root, className]} {style}>
  {#if addonBefore}<span class={parts['addon-before']}>{@render part(addonBefore)}</span>{/if}
  <span class={parts.field}>
    {#if stepper && controls}
      <button type="button" class={parts.decrease} aria-label={text('ispa.input-number.decrease', 'Decrease')} disabled={locked}><svg class={parts['step-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h12" /></svg></button>
    {/if}
    <input aria-invalid={status === 'error' ? 'true' : undefined} {...rest} type="number" class={[parts.input, stepper && `${parts.input!.split(' ')[0]}--stepper`]} bind:value bind:this={input} />
    {#if stepper && controls}
      <button type="button" class={parts.increase} aria-label={text('ispa.input-number.increase', 'Increase')} disabled={locked}><svg class={parts['step-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg></button>
    {/if}
    {#if !stepper && controls && !locked}
      <span class={parts.controls}>
        <button type="button" tabindex="-1" class={parts.control} aria-label={text('ispa.input-number.increase', 'Increase')}><svg class={parts['control-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l5-5 5 5" /></svg></button>
        <button type="button" tabindex="-1" class={[parts.control, parts['control-down']]} aria-label={text('ispa.input-number.decrease', 'Decrease')}><svg class={parts['control-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5" /></svg></button>
      </span>
    {/if}
  </span>
  {#if addonAfter}<span class={parts['addon-after']}>{@render part(addonAfter)}</span>{/if}
</span>
