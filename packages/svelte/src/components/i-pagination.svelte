<!--
  What it does: Page numbers with previous and next, jumps, a total and a page size list, as buttons or as real links.
  Docs: https://element.ispa.tech/components/pagination
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/input.css'
  import '@ispa-tech/element-css/pagination.css'
  import { bemClasses, inputRecipe, pageAfterResize, pageCount, pageRange, pageWindow, paginationRecipe, isImeKey } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'
  import ISelect from './i-select.svelte'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
    /** The page, from 1. */
    current?: number
    /** Items on a page. */
    pageSize?: number
    total?: number
    onchange?: (page: number, pageSize: number) => void
    /** The address of a page. With it the pages are links. */
    href?: (page: number) => string
    /** The text before the pages, from the total and the first and last item number of the page. */
    showTotal?: (total: number, range: [number, number]) => string
    /** Left out, the page size list shows when there are more than 50 items. */
    showSizeChanger?: boolean
    pageSizeOptions?: number[]
    /** What stays after a new page size: `page`, the number of the page while it exists, or `item`, the first item on screen. */
    keepOnResize?: 'item' | 'page'
    /** Previous, a page field and next, nothing else. */
    simple?: boolean
    /** One page less on each side of the current page, and jumps of three pages. */
    showLessItems?: boolean
    /** `base` or `xs`. */
    size?: 'base' | 'xs'
    disabled?: boolean
  }
  let {
    current = $bindable(1), pageSize = $bindable(10), total = 0, onchange, href, showTotal, showSizeChanger, pageSizeOptions = [10, 20, 50, 100], keepOnResize = 'page', simple, showLessItems = false, size, disabled = false, class: className, 'aria-label': named, ...rest
  }: Props = $props()
  const text = getTexts()
  const pages = $derived(pageCount(total, pageSize))
  // A page past the end (records were removed) shows the last page.
  const page = $derived(Math.min(Math.max(1, current), Math.max(1, pages)))
  const jump = $derived(showLessItems ? 3 : 5)
  const look = $derived(bemClasses(paginationRecipe, { size }))
  const parts = $derived(look.parts)
  const field = $derived(bemClasses(inputRecipe, { size }))
  const clamp = (next: number) => Math.min(Math.max(1, Math.trunc(next)), Math.max(1, pages))

  function go(next: number) {
    if (disabled || !Number.isFinite(next) || clamp(next) === page) return
    current = clamp(next)
    onchange?.(current, pageSize)
  }
  function resize(next: number) {
    if (next === pageSize) return
    // The page stays when it still exists; with fewer pages it moves to the last one.
    const kept = pageAfterResize(page, pageSize, next, total, keepOnResize)
    pageSize = next
    current = kept
    onchange?.(kept, next)
  }
  // The page field of `simple`: it shows the page on screen, also when the typed one did not exist.
  function commit(input: HTMLInputElement) {
    if (input.value.trim() !== '') go(Number(input.value))
    input.value = String(page)
  }

  const jumpLabel = (way: 'prev' | 'next') => text(`ispa.pagination.${way}${jump}`, `${way === 'prev' ? 'Previous' : 'Next'} ${jump} Pages`)
  interface Entry { key: string; to: number; text?: string | number; icon?: string; label?: string; current?: boolean; off?: boolean }
  const previous = $derived({ key: 'previous', to: page - 1, icon: 'M12.5 4 6.5 10l6 6', label: text('ispa.pagination.prev', 'Previous Page'), off: page <= 1 })
  const following = $derived({ key: 'following', to: page + 1, icon: 'm7.5 4 6 6-6 6', label: text('ispa.pagination.next', 'Next Page'), off: page >= pages })
  const middle: Entry[] = $derived([
    ...(pages === 0 ? [{ key: 'none', to: 1, text: 1, off: true }] : []),
    ...pageWindow(page, pages, showLessItems).map((slot) =>
      slot === 'prev' || slot === 'next'
        ? { key: slot, to: page + (slot === 'prev' ? -jump : jump), text: '•••', label: jumpLabel(slot) }
        : { key: String(slot), to: slot, text: slot, current: slot === page },
    ),
  ])
  const sizes = $derived(pageSizeOptions.includes(pageSize) ? pageSizeOptions : [...pageSizeOptions, pageSize].sort((a, b) => a - b))
</script>

{#snippet inside(entry: Entry)}{#if entry.icon}<svg class={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={entry.icon} /></svg>{:else}{entry.text}{/if}{/snippet}

{#snippet item(entry: Entry)}
  <li class={parts.entry}>
    {#if !href}
      <button type="button" class={parts.item} aria-label={entry.label} aria-current={entry.current ? 'page' : undefined} disabled={disabled || entry.off} onclick={() => go(entry.to)}>{@render inside(entry)}</button>
    {:else if disabled || entry.off}
      <!-- svelte-ignore a11y_missing_attribute (a link that cannot be followed has no address) -->
      <a class={parts.item} role="link" aria-disabled="true" aria-current={entry.current ? 'page' : undefined} aria-label={entry.label}>{@render inside(entry)}</a>
    {:else}
      <a
        class={parts.item}
        href={href(clamp(entry.to))}
        aria-current={entry.current ? 'page' : undefined}
        aria-label={entry.label}
        onclick={(event) => {
          // A click that opens another tab leaves this page as it is.
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) go(entry.to)
        }}
      >{@render inside(entry)}</a>
    {/if}
  </li>
{/snippet}

<nav aria-label={named ?? text('ispa.pagination.label', 'Pagination')} {...rest} class={[look.root, className]}>
  <ul class={parts.list}>
    {#if showTotal}<li class={parts.total}>{showTotal(total, pageRange(page, pageSize, total))}</li>{/if}
    {@render item(previous)}
    {#if simple}
      <li class={parts.entry} style="display: inline-flex; align-items: center; gap: 8px">
        <span class={field.root}>
          <span class={field.parts.field} style="padding: 0">
            <input
              class={field.parts.input}
              style="width: 48px; flex: none; text-align: center; font-size: 14px"
              inputmode="numeric"
              aria-label={text('ispa.pagination.label', 'Pagination')}
              value={page}
              {disabled}
              onkeydown={(event) => event.key === 'Enter' && !isImeKey(event) && commit(event.currentTarget)}
              onblur={(event) => commit(event.currentTarget)}
            />
          </span>
        </span>
        <span>{`/ ${pages}`}</span>
      </li>
    {:else}
      {#each middle as entry (entry.key)}{@render item(entry)}{/each}
    {/if}
    {@render item(following)}
    {#if showSizeChanger ?? total > 50}
      <li class={parts.entry}>
        <ISelect
          style="width: 112px; min-width: 112px"
          bind:value={() => pageSize, (next) => resize(Number(next))}
          options={sizes.map((value) => ({ value, label: `${value} ${text('ispa.pagination.perPage', '/ page')}` }))}
          {size}
          {disabled}
          aria-label={text('ispa.pagination.pageSize', 'Page size')}
        />
      </li>
    {/if}
  </ul>
</nav>
