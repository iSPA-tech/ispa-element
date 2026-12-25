<!--
  What it does: Short hint beside an element, the children, on hover and on keyboard focus.
  Docs: https://element.ispa.tech/components/tooltip
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/tooltip.css'
  import { bemClasses, tooltipRecipe, type Placement } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The hint. */
    title?: string | Snippet
    placement?: Placement
    /** Show or hide from the page. Left out, the pointer and the focus decide. */
    open?: boolean
    /** Seconds the pointer rests on the trigger before the tooltip opens. */
    mouseEnterDelay?: number
  }
  let { title, placement, open, mouseEnterDelay, children, ...rest }: Props = $props()
  const { root } = bemClasses(tooltipRecipe)
  let tag = $state<HTMLElement & { show(): void; hide(): void }>()
  behave()

  $effect(() => {
    const el = tag
    const want = open
    if (!el || want === undefined) return
    void customElements.whenDefined('ispa-tooltip').then(() => (want ? el.show() : el.hide()))
  })
</script>

<ispa-tooltip {...rest} text={typeof title === 'string' ? title : undefined} {placement} delay={mouseEnterDelay === undefined ? undefined : mouseEnterDelay * 1000} bind:this={tag}>{@render children?.()}{#if typeof title === 'function'}<div
      class={root}
      role="tooltip"
      popover="manual"
    >{@render title()}</div>{/if}</ispa-tooltip>
