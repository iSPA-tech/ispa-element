<!--
  What it does: Stack of panels whose headers open and close their content. Each panel is a `<details>`, so it needs no script.
  Docs: https://element.ispa.tech/components/collapse
-->
<script module lang="ts">
  import type { Snippet } from 'svelte'

  export interface ICollapseItem {
    key: string
    header: string | Snippet
    /** At the end of the header. */
    extra?: string | Snippet
    content?: string | Snippet
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/collapse.css'
  import { bemClasses, collapseRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
    items: ICollapseItem[]
    /** The keys of the open panels. */
    open?: string[]
    /** One panel open at most. A string is the name that the panels share. */
    accordion?: boolean | string
    /** True when left out. */
    bordered?: boolean
    ghost?: boolean
    /** `xs`, `base` or `lg`. */
    size?: string
    onchange?: (keys: string[]) => void
  }
  let { items, open = $bindable([]), accordion, bordered = true, ghost, size, onchange, class: className, ...rest }: Props = $props()
  const uid = $props.id()
  const picked = $derived(recipeValue(collapseRecipe, 'size', size))
  const look = $derived(ghost ? 'ghost' : bordered ? 'framed' : 'borderless')
  // The padding is a choice for the content alone: the root does not name it.
  const root = $derived(bemClasses(collapseRecipe, { look, size: picked, padding: false }).root)
  const parts = $derived(bemClasses(collapseRecipe, { look, size: picked, padding: `${look}-${picked}` }).parts)
  const name = $derived(typeof accordion === 'string' ? accordion : accordion ? uid : undefined)
  const opened = $derived(name ? open.slice(0, 1) : open)

  function toggled(key: string, now: boolean) {
    if (now === opened.includes(key)) return
    const next = now ? (name ? [key] : [...opened, key]) : opened.filter((one) => one !== key)
    open = next
    onchange?.(next)
  }
</script>

{#snippet part(content: string | Snippet | undefined)}{#if typeof content === 'string'}{content}{:else}{@render content?.()}{/if}{/snippet}

<div {...rest} class={[root, className]}>
  {#each items as item (item.key)}
    <details class={parts.panel} {name} open={opened.includes(item.key)} ontoggle={(event) => toggled(item.key, event.currentTarget.open)}>
      <summary class={parts.header}>
        <span class={parts.button}>
          <svg class={parts.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4l6 6-6 6" /></svg>
          <span class={parts['header-text']}>{@render part(item.header)}</span>
        </span>
        {#if item.extra}<span class={parts.extra}>{@render part(item.extra)}</span>{/if}
      </summary>
      <div class={parts['content-wrap']}>
        <div class={parts.content}>{@render part(item.content)}</div>
      </div>
    </details>
  {/each}
</div>
