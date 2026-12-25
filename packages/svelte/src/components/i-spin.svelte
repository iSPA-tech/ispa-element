<!--
  What it does: A turning ring while something loads, alone or over the content.
  Docs: https://element.ispa.tech/components/spin
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/spin.css'
  import { bemClasses, spinRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends HTMLAttributes<HTMLElement> {
    /** True when left out. */
    spinning?: boolean
    /** Text under the ring. */
    tip?: string | Snippet
    /** `small`, `default` or `large`. */
    size?: string
    /** Replaces the ring. */
    indicator?: Snippet
    /** The content the ring stands over. Left out, the ring stands alone. */
    children?: Snippet
  }
  let { spinning = true, tip, size, indicator, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const look = $derived(bemClasses(spinRecipe, { size, layout: children ? 'around' : 'alone', spinning }))
  const parts = $derived(look.parts)

  // Inert content loses the focus: remember what had it and give it back, unless the person has moved on.
  let content = $state<HTMLElement>()
  let had: HTMLElement | null = null
  $effect.pre(() => {
    if (spinning && content?.contains(document.activeElement)) had = document.activeElement as HTMLElement
  })
  $effect(() => {
    if (spinning) return
    if (had?.isConnected && (!document.activeElement || document.activeElement === document.body)) had.focus({ preventScroll: true })
    had = null
  })
</script>

{#snippet ring()}
  {#if indicator}{@render indicator()}{:else}<span class={parts.indicator} aria-hidden="true"></span>{/if}
  {#if tip}<span class={parts.tip}>{#if typeof tip === 'string'}{tip}{:else}{@render tip()}{/if}</span>{:else}<span class={parts.label}>{text('ispa.spin.loading', 'Loading')}</span>{/if}
{/snippet}

{#if children}
  <div {...rest} class={[look.root, className]}>
    <div bind:this={content} class={parts.content} aria-busy={spinning ? 'true' : undefined} inert={spinning}>{@render children()}</div>
    {#if spinning}<div class={parts.overlay} role="status">{@render ring()}</div>{/if}
  </div>
{:else if spinning}
  <span role="status" {...rest} class={[look.root, className]}>{@render ring()}</span>
{/if}
