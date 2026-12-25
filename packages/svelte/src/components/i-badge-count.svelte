<!--
  What it does: A number or a dot on the corner of an element, or a coloured dot before a status.
  Docs: https://element.ispa.tech/components/badge-count
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/badge-count.css'
  import { badgeCountRecipe, bemClasses } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    count?: number | string | null
    /** A small dot in place of the number. */
    dot?: boolean
    /** Above this, the count shows as `99+`. */
    overflowCount?: number
    showZero?: boolean
    /** A coloured dot before `text`, inline: `success`, `processing`, `default`, `error` or `warning`. */
    status?: string
    text?: string
    /** `[x, y]` in pixels, from the top right corner. */
    offset?: [number, number]
    /** What a screen reader hears in place of the number or the dot. */
    label?: string
  }
  let { count = null, dot, overflowCount = 99, showZero, status, text, offset, label, class: className, children, ...rest }: Props = $props()
  const look = $derived(bemClasses(badgeCountRecipe, { kind: status ? 'inline' : 'corner', status: status || false, wraps: Boolean(children) }))
  const n = $derived(Number(count))
  const shown = $derived(count === null || count === '' || (n === 0 && !showZero) ? null : Number.isNaN(n) ? String(count) : n > overflowCount ? `${overflowCount}+` : String(n))
  const style = $derived(children && offset ? `margin-right: ${-offset[0]}px; margin-top: ${offset[1]}px` : undefined)
  const hidden = $derived(label ? ('true' as const) : undefined)
</script>

<span {...rest} class={[look.root, className]}>
  {#if status}
    <span class={look.parts.status} aria-hidden="true"></span>
    {#if text}<span class={look.parts.text}>{text}</span>{/if}
  {:else}
    {@render children?.()}
    {#if dot}<span class={look.parts.dot} {style} aria-hidden={hidden}></span>{:else if shown !== null}<span class={look.parts.count} {style} aria-hidden={hidden}>{shown}</span>{/if}
    {#if label && (dot || shown !== null)}<span class={look.parts.label}>{label}</span>{/if}
  {/if}
</span>
