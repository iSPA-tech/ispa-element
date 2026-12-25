<!--
  What it does: What a list or a page shows when there is nothing in it.
  Docs: https://element.ispa.tech/components/empty
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/empty.css'
  import { bemClasses, emptyRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    /** The path of a picture of 24 by 24 for the circle, or a snippet. Left out, an inbox. */
    icon?: string | Snippet
    /** What is missing. */
    title?: string | Snippet
    /** One sentence on why it is empty or what to do next. */
    description?: string | Snippet
    /** The small look of a table or a select. */
    simple?: boolean
    action?: Snippet
  }
  const INBOX =
    'M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19Z'
  let { icon = INBOX, title, description, simple, action, class: className, ...rest }: Props = $props()
  const text = getTexts()
  const look = $derived(bemClasses(emptyRecipe, { look: simple ? 'simple' : 'default' }))
  const size = $derived(simple ? 20 : 24)
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<div {...rest} class={[look.root, className]}>
  <div class={look.parts.image}>
    <span class={look.parts.circle}>
      {#if typeof icon === 'string'}<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={icon} /></svg>{:else}{@render icon()}{/if}
    </span>
  </div>
  <p class={look.parts.title}>{@render part(title || text('ispa.empty.title', 'Nothing here yet'))}</p>
  {#if description}<p class={look.parts.description}>{@render part(description)}</p>{/if}
  {#if action}<div class={look.parts.action}>{@render action()}</div>{/if}
</div>
