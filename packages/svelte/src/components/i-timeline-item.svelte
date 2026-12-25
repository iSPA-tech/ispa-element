<!--
  What it does: One event of a timeline.
  Docs: https://element.ispa.tech/components/timeline
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/timeline-item.css'
  import { bemClasses, cssColor, timelineItemRecipe } from '@ispa-tech/element-core'
  import { getContext } from 'svelte'
  import type { HTMLLiAttributes } from 'svelte/elements'
  import { TIMELINE } from './i-timeline.svelte'

  interface Props extends Omit<HTMLLiAttributes, 'color'> {
    /** `blue`, `green`, `red`, `gray`, `processing`, `success`, `warning`, `error`, or a hex or rgb colour; anything else renders as `blue`. Not used with `progress`. */
    color?: string
  }
  let { color, class: className, children, ...rest }: Props = $props()
  const filling = getContext<(() => boolean) | undefined>(TIMELINE)
  const progress = $derived(filling?.() ?? false)
  const custom = $derived(progress ? undefined : cssColor(color))
  const look = $derived(bemClasses(timelineItemRecipe, { color: progress || custom ? false : color, progress }))
</script>

<li {...rest} class={[look.root, className]} data-state={progress ? 'lit' : undefined}>
  <span class={look.parts.line} aria-hidden="true">{#if progress}<span class={look.parts['line-fill']}></span>{/if}</span>
  <span class={look.parts.dot} style={custom && `background-color: ${custom}`} aria-hidden="true"></span>
  <div data-part="content">{@render children?.()}</div>
</li>
