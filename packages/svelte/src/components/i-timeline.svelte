<!--
  What it does: Events one under the other, on a line. With `progress` the line fills as the page is read.
  Docs: https://element.ispa.tech/components/timeline
-->
<script module lang="ts">
  /** Tells the items that the line of their timeline fills. */
  export const TIMELINE = Symbol('timeline')
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/timeline.css'
  import { bemClasses, timelineRecipe } from '@ispa-tech/element-core'
  import { setContext } from 'svelte'
  import type { HTMLOlAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends HTMLOlAttributes {
    /** The line fills and the items light up as the page is read, under `data-motion="expressive"` only; otherwise every item is lit and the line is full. */
    progress?: boolean
  }
  let { progress = false, class: className, children, ...rest }: Props = $props()
  setContext(TIMELINE, () => progress)
  const { root } = bemClasses(timelineRecipe)
  behave()
</script>

<!-- `role` is written out: Safari drops the list role of a list without markers. -->
{#snippet list()}<ol role="list" {...rest} class={[root, className]}>{@render children?.()}</ol>{/snippet}

{#if progress}<ispa-timeline>{@render list()}</ispa-timeline>{:else}{@render list()}{/if}
