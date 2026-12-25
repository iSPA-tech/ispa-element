<!--
  What it does: A short list of what waits for the person, the most urgent first, each with a link or a button.
  Docs: https://element.ispa.tech/components/attention-strip
-->
<script module lang="ts">
  export interface AttentionItem {
    key: string
    /** `true` marks a yes/no condition, shown as "!". A row with 0 or `false` is not shown. */
    count: number | boolean
    label: string
    description?: string
    /** Text of the link or button. */
    action?: string
    /** `danger`; anything else is a warning. */
    tone?: string
    primary?: boolean
    /** Gives the row a link. */
    href?: string
    /** Without `href`, gives the row a button. */
    onaction?: () => void
    disabled?: boolean
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/attention-strip.css'
  import { attentionStripRecipe, bemClasses, safeHref } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
    items: AttentionItem[]
    /** Maximum number of rows shown. */
    max?: number
    title?: string
  }
  let { items, max = 6, title, class: className, ...rest }: Props = $props()
  const id = $props.id()
  const text = getTexts()
  const KEY = 'text.dashboard.attention.'
  const weight = (item: AttentionItem) => (item.count === true ? 1 : Number(item.count) || 0)
  const toneOf = (item: AttentionItem) => (item.tone === 'danger' ? 'danger' : 'warning')
  // Danger first, then by count, both keeping the given order between equals.
  const rows = $derived(
    items
      .filter((item) => weight(item) > 0)
      .sort((a, b) => Number(toneOf(b) === 'danger') - Number(toneOf(a) === 'danger') || weight(b) - weight(a))
      .slice(0, max),
  )
  const { root, parts } = bemClasses(attentionStripRecipe, { tone: false, look: false })
</script>

{#if rows.length}
  <section aria-labelledby={id} {...rest} class={[root, className]}>
    <header class={parts.header}>
      <span {id} class={parts.title}>{title ?? text(`${KEY}title`, 'Needs attention')}</span>
      <span class={parts.total}>{rows.length}</span>
    </header>
    <div role="list" class={parts.list}>
      {#each rows as item (item.key)}
        {const row = $derived(bemClasses(attentionStripRecipe, { tone: toneOf(item), look: item.primary ? 'primary' : 'secondary', pressable: true }).parts)}
        {const href = $derived(safeHref(item.href))}
        {const action = $derived(item.action || text(`${KEY}open`, 'Handle'))}
        <div role="listitem" class={row.row}>
          <span class={row.count}>{item.count === true ? '!' : item.count}</span>
          <div class={row.body}>
            <div class={row.label}>{item.label}</div>
            {#if item.description}<div class={row.description}>{item.description}</div>{/if}
          </div>
          {#if href && !item.disabled}
            <a {href} class={row.action}>{action}</a>
          {:else if href || item.onaction}
            <button type="button" disabled={item.disabled} onclick={item.onaction} class={row.action}>{action}</button>
          {/if}
        </div>
      {/each}
    </div>
  </section>
{/if}
