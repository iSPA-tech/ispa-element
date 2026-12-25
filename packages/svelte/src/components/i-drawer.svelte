<!--
  What it does: Panel that slides in from an edge of the screen over the page, on a native modal dialog. `bind:open` opens it, or a button with
  `commandfor` and `command="show-modal"`. Docs: https://element.ispa.tech/components/drawer
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/drawer.css'
  import { bemClasses, CLOSE_ICON, cssLength, drawerRecipe, recipeValue } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLDialogAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  /** Every other attribute goes to the `<dialog>`, for example `closedby`: `closerequest` leaves out the dark area, `none` leaves out Escape too. */
  interface Props extends Omit<HTMLDialogAttributes, 'title' | 'open'> {
    open?: boolean
    title?: string | Snippet
    /** The end of the header. */
    extra?: string | Snippet
    footer?: string | Snippet
    /** `right`, `left`, `top` or `bottom`. */
    placement?: string
    /** Width on the left and right. */
    width?: number | string
    /** Height on the top and bottom. */
    height?: number | string
    closable?: boolean
    /** Cancel, Escape, the corner or the dark area. `preventDefault()` keeps the drawer open. */
    oncancel?: (event: Event) => void
  }
  const auto = $props.id()
  let {
    id = auto, open = $bindable(false), title, extra, footer, placement, width = 378, height = 378, closable = true, closedby,
    ontoggle, onclose, class: className, children, ...rest
  }: Props = $props()
  const text = getTexts()
  const edge = $derived(recipeValue(drawerRecipe, 'placement', placement))
  const look = $derived(bemClasses(drawerRecipe, { placement: edge }))
  const parts = $derived(look.parts)
  let dialog = $state<HTMLDialogElement>()
  behave()

  $effect(() => {
    if (!dialog || open === dialog.open) return
    if (open) dialog.showModal()
    else dialog.close()
  })
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<ispa-dialog>
  <!-- `toggle` tells of a dialog that a command opened. -->
  <dialog
    {closedby}
    aria-labelledby={title ? `${id}-title` : undefined}
    {...rest}
    {id}
    class={[look.root, className]}
    bind:this={dialog}
    ontoggle={(event) => {
      open = event.newState === 'open'
      ontoggle?.(event)
    }}
    onclose={(event) => {
      open = false
      onclose?.(event)
    }}
  >
    <div class={parts.wrap}>
      <div class={parts.panel} style={edge === 'left' || edge === 'right' ? `width: ${cssLength(width)}` : `height: ${cssLength(height)}`}>
        {#if title || extra || closable}
          <div class={parts.header}>
            {#if closable}
              <button type="button" class={parts.close} aria-label={text('ispa.drawer.close', 'Close')} commandfor={id} command={closedby === 'none' ? 'close' : 'request-close'}>
                <svg class={parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={CLOSE_ICON} /></svg>
              </button>
            {/if}
            {#if title}<h2 id={`${id}-title`} class={parts.title}>{@render part(title)}</h2>{/if}
            {#if extra}<div class={parts.extra}>{@render part(extra)}</div>{/if}
          </div>
        {/if}
        <div class={parts.body}>{@render children?.()}</div>
        {#if footer}<div class={parts.footer}>{@render part(footer)}</div>{/if}
      </div>
    </div>
  </dialog>
</ispa-dialog>
