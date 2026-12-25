<!--
  What it does: Placeholder lines, and a round block, while content loads.
  Docs: https://element.ispa.tech/components/skeleton
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/skeleton.css'
  import { bemClasses, skeletonRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Number of text lines; the last one is shorter. */
    lines?: number
    /** Round block before the lines. */
    avatar?: boolean
  }
  let { lines = 3, avatar, class: className, ...rest }: Props = $props()
  const text = getTexts()
  const { root, parts } = bemClasses(skeletonRecipe)
  const count = $derived(Math.max(1, Math.trunc(lines) || 1))
</script>

<div role="status" aria-busy="true" {...rest} class={[root, className]}>
  <span class={parts.label}>{text('ispa.skeleton.loading', 'Loading')}</span>
  {#if avatar}<span class={parts.avatar} aria-hidden="true"></span>{/if}
  <span class={parts.blocks} aria-hidden="true">
    {#each { length: count }, i}<span class={count > 1 && i === count - 1 ? parts['line-end'] : parts.line}></span>{/each}
  </span>
</div>
