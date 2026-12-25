<!--
  What it does: The trail of pages from the home page down to the current one.
  Docs: https://element.ispa.tech/components/breadcrumb
-->
<script module lang="ts">
  export interface Crumb {
    key?: string
    label: string
    href?: string
    /** Without `href`, the crumb is a button that looks like the link. */
    onclick?: () => void
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/breadcrumb.css'
  import { bemClasses, breadcrumbRecipe, safeHref } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The trail from the home page down to the current page, which is shown as text. */
    items: Crumb[]
    /** `chevron` or `slash`. */
    separator?: string
    /** Accessible name of the navigation. */
    label?: string
  }
  let { items, separator = 'chevron', label, class: className, ...rest }: Props = $props()
  const text = getTexts()
  const { root, parts } = bemClasses(breadcrumbRecipe)
</script>

<nav aria-label={label || text('ispa.breadcrumb.label', 'Breadcrumb')} {...rest} class={[root, className]}>
  <ol class={parts.list}>
    {#each items as crumb, index (crumb.key ?? index)}
      {const last = $derived(index === items.length - 1)}
      {const href = $derived(safeHref(crumb.href))}
      <li class={parts.item}>
        {#if !last && href}
          <a class={parts.link} title={crumb.label} {href} onclick={crumb.onclick}>{crumb.label}</a>
        {:else if !last && !crumb.href && crumb.onclick}
          <button type="button" class={parts.link} title={crumb.label} onclick={crumb.onclick}>{crumb.label}</button>
        {:else}
          <span class={parts.current} aria-current={last ? 'page' : undefined} title={crumb.label}>{crumb.label}</span>
        {/if}
        {#if !last}
          <span class={parts.separator} aria-hidden="true">
            {#if separator === 'slash'}/{:else}<svg class={parts.chevron} viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" /></svg>{/if}
          </span>
        {/if}
      </li>
    {/each}
  </ol>
</nav>
