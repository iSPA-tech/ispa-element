<!--
  What it does: A box with a title bar and a body.
  Docs: https://element.ispa.tech/components/card
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/card.css'
  import { bemClasses, cardRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import ISkeleton from './i-skeleton.svelte'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** Give a snippet with a heading when the card is a section of the page. */
    title?: string | Snippet
    /** Content at the end of the title bar. */
    extra?: string | Snippet
    /** `default` or `small`. */
    size?: string
    bordered?: boolean
    /** Shows skeleton lines in place of the content. */
    loading?: boolean
  }
  let { title, extra, size, bordered = true, loading, class: className, children, ...rest }: Props = $props()
  const look = $derived(bemClasses(cardRecipe, { size, bordered }))
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<div {...rest} class={[look.root, className]} aria-busy={loading ? 'true' : undefined}>
  {#if title || extra}
    <div class={look.parts.head}>
      <div class={look.parts.title}>{#if title}{@render part(title)}{/if}</div>
      {#if extra}<div class={look.parts.extra}>{@render part(extra)}</div>{/if}
    </div>
  {/if}
  <div class={look.parts.body}>{#if loading}<ISkeleton lines={4} />{:else}{@render children?.()}{/if}</div>
</div>
