<!--
  What it does: On/off control with a sliding knob, a native checkbox, and an optional text, title and description.
  Docs: https://element.ispa.tech/components/switch
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/switch.css'
  import { bemClasses, switchRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { restored } from '../behaviour.svelte.ts'

  /** `class` and `style` go to the root; every other attribute goes to the native checkbox. */
  interface Props extends Omit<HTMLInputAttributes, 'type' | 'size' | 'title'> {
    /** The text after the switch. With only `textOn`, it shows in both states. */
    textOn?: string | Snippet
    textOff?: string | Snippet
    /** Heading and help line before the switch. */
    title?: string
    desc?: string
    /** `small`, `default` or `big`. */
    size?: string
    /** Track tone when on and when off. */
    colorOn?: string
    colorOff?: string
    /** Check or cross on the knob. */
    showIcon?: boolean
    /** `right` lets the title block take the free space. */
    float?: 'left' | 'right'
  }
  const id = $props.id()
  let { checked = $bindable(), textOn, textOff, title, desc, size, colorOn, colorOff, showIcon = false, float = 'left', class: className, style, ...rest }: Props = $props()
  const titled = $derived(Boolean(title || desc))
  const picked = $derived({ size, tone: colorOff, 'float-right': float === 'right' })
  const root = $derived(bemClasses(switchRecipe, { ...picked, 'with-text': titled, alone: !titled }).root)
  const parts = $derived(bemClasses(switchRecipe, picked).parts)
  // The label alone takes its look from a state: the style sheet changes it when the box is checked.
  const label = $derived(bemClasses(switchRecipe, { ...picked, off: true, clickable: !rest.disabled, blocked: Boolean(rest.disabled) }).parts.label)
  // The colour when on is a modifier of the control, which the style sheet reads.
  const on = $derived(colorOn && `${parts.control!.split(' ')[0]}--${colorOn}`)
  let input = $state<HTMLInputElement>()
  restored(() => input, () => input!.checked !== Boolean(checked) && (checked = input!.checked))
</script>

{#snippet words(text: string | Snippet)}{#if typeof text === 'string'}{text}{:else}{@render text()}{/if}{/snippet}

<svelte:element this={textOn || textOff ? 'label' : 'span'} class={[root, className]} {style}>
  {#if titled}
    <span class={parts.text}>
      {#if title}<span id={`${id}-title`} class={parts.title}>{title}</span>{/if}
      {#if desc}<span id={`${id}-desc`} class={parts.desc}>{desc}</span>{/if}
    </span>
  {/if}
  <span class={[parts.control, on]}>
    <span class={parts.track}></span>
    <span class={parts.knob}>
      {#if showIcon}
        <span class={parts['icon-off']}><svg class={parts.glyph} fill="none" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 8l2-2m0 0l2-2M6 6L4 4m2 2l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
        <span class={parts['icon-on']}><svg class={parts.glyph} fill="currentColor" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.707 5.293a1 1 0 00-1.414 1.414l1.414-1.414zM5 8l-.707.707a1 1 0 001.414 0L5 8zm4.707-3.293a1 1 0 00-1.414-1.414l1.414 1.414zm-7.414 2l2 2 1.414-1.414-2-2-1.414 1.414zm3.414 2l4-4-1.414-1.414-4 4 1.414 1.414z" /></svg></span>
      {/if}
    </span>
    <input aria-labelledby={title ? `${id}-title` : undefined} aria-describedby={desc ? `${id}-desc` : undefined} {...rest} type="checkbox" role="switch" class={parts.input} bind:this={input} bind:checked />
  </span>
  <!-- Both texts are written: the style sheet shows the one of the state. -->
  {#if textOff}
    <span class={label}>{#if textOn}<span class={parts['text-on']}>{@render words(textOn)}</span>{/if}<span class={parts['text-off']}>{@render words(textOff)}</span></span>
  {:else if textOn}<span class={label}>{@render words(textOn)}</span>{/if}
</svelte:element>
