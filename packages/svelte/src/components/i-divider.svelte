<!--
  What it does: A line between two blocks or two links, with or without text in it.
  Docs: https://element.ispa.tech/components/divider
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/divider.css'
  import { bemClasses, dividerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends HTMLAttributes<HTMLElement> {
    /** `horizontal` or `vertical`; anything else renders as `horizontal`. */
    type?: string
    /** Where the text sits: `left`, `center` or `right`. */
    orientation?: string
    dashed?: boolean
  }
  let { type, orientation, dashed, class: className, children, ...rest }: Props = $props()
  const upright = $derived(type === 'vertical')
  // With text there is no `role="separator"`: what is inside a separator is not read out, and the text must be.
  const labelled = $derived(!upright && Boolean(children))
  const kind = $derived(upright ? 'upright' : labelled ? 'labelled' : 'rule')
  const look = $derived(
    bemClasses(dividerRecipe, { look: dashed ? `${kind}-dashed` : kind, orientation: labelled ? recipeValue(dividerRecipe, 'orientation', orientation) : false }),
  )
</script>

<svelte:element this={upright ? 'span' : 'div'} {...rest} class={[look.root, className]} role={labelled ? undefined : 'separator'} aria-orientation={upright ? 'vertical' : undefined}>
  {#if labelled}<span class={look.parts.text}>{@render children?.()}</span>{/if}
</svelte:element>
