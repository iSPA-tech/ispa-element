<!--
  What it does: A bar at the bottom of the window with the next step for unsaved changes or selected rows.
  Docs: https://element.ispa.tech/components/action-bar
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/action-bar.css'
  import { actionBarRecipe, bemClasses, releaseFocus, watchEdgeOffset } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Whether the bar is shown. */
    open?: boolean
    /** `unsaved` or `bulk`: which message is used when there are no children. */
    variant?: string
    /** How many rows are selected; used by `bulk`. */
    count?: number
    /** The buttons at the end. */
    actions?: Snippet
  }
  let { open = false, variant = 'unsaved', count = 0, actions, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const { root, parts } = bemClasses(actionBarRecipe)
  const message = $derived(
    variant === 'bulk'
      ? text('ispa.action-bar.selected', '{n} selected').replace('{n}', String(Number.isFinite(count) ? count : 0))
      : text('ispa.action-bar.unsaved', 'You have unsaved changes'),
  )
  let bar = $state<HTMLElement>()
  // The height the bar takes, so that what is fixed to the bottom of the window can stack above it.
  $effect(() => (bar ? watchEdgeOffset(bar, '--ispa-action-bar-offset', 12) : undefined))
  // The button that closes the bar is inside it: the focus goes back before the bar is hidden.
  let returnTo: HTMLElement | null = null
  $effect.pre(() => {
    if (!open && bar) releaseFocus(bar, returnTo)
  })
  $effect(() => {
    const el = bar
    if (!el) return
    const remember = ({ relatedTarget: from }: FocusEvent) => {
      if (from instanceof HTMLElement && !el.contains(from)) returnTo = from
    }
    el.addEventListener('focusin', remember)
    return () => el.removeEventListener('focusin', remember)
  })
</script>

<!-- `hidden` takes the bar out of the tab order too. It stays on the page, so that its message is announced when it changes. -->
<div {...rest} bind:this={bar} class={[root, className]} hidden={!open}>
  <div class={parts.panel}>
    <p class={parts.message} role="status" aria-live="polite">{#if children}{@render children()}{:else}{message}{/if}</p>
    {#if actions}<div class={parts.actions}>{@render actions()}</div>{/if}
  </div>
</div>
