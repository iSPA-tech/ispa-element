<!--
  What it does: Views of one page, one at a time, chosen from a row of tabs.
  Docs: https://element.ispa.tech/components/tabs
-->
<script module lang="ts">
  import type { Snippet } from 'svelte'

  export interface ITab {
    key: string
    label: string | Snippet
    content?: string | Snippet
    disabled?: boolean
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/tabs.css'
  import { bemClasses, tabsRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave, keepInStep, type Tag } from '../behaviour.svelte.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
    items: ITab[]
    /** The key of the tab that is open; left out, the first one that can be chosen. */
    active?: string
    /** `line` or `card`. */
    type?: string
    /** `xs`, `base` or `lg`, for the line. */
    size?: string
    /** Names the row of tabs. */
    label?: string
    onchange?: (key: string) => void
  }
  let { items, active = $bindable(), type, size, label, onchange, class: className, ...rest }: Props = $props()
  const look = $derived(bemClasses(tabsRecipe, { type, size: type === 'card' ? false : size }))
  const open = $derived(items.some((item) => item.key === active) ? active : items.find((item) => !item.disabled)?.key)

  let tag = $state<Tag>()
  behave()
  const seen = keepInStep(() => tag, () => open, () => items.map((item) => item.disabled))
  function onChange(event: Event) {
    if (event.target !== tag) return
    active = items[(event as CustomEvent<{ index: number }>).detail.index]!.key
    seen()
    onchange?.(active)
  }
</script>

{#snippet part(content: string | Snippet | undefined)}{#if typeof content === 'string'}{content}{:else}{@render content?.()}{/if}{/snippet}

<ispa-tabs {...rest} class={[look.root, className]} bind:this={tag} {...{ 'onispa:change': onChange }}>
  <div class={look.parts.list} role="tablist" aria-label={label}>
    {#each items as item (item.key)}
      <button type="button" class={look.parts.tab} role="tab" aria-selected={item.key === open} aria-disabled={item.disabled ? 'true' : undefined}>{@render part(item.label)}</button>
    {/each}
  </div>
  {#each items as item (item.key)}
    <div class={look.parts.panel} role="tabpanel" hidden={item.key !== open}>{@render part(item.content)}</div>
  {/each}
</ispa-tabs>
