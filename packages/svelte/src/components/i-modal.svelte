<!--
  What it does: Dialog over the page with a title, a body and two buttons. `bind:open` opens it, or a button with `commandfor` and `command="show-modal"`.
  Docs: https://element.ispa.tech/components/modal
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/modal.css'
  import { bemClasses, CLOSE_ICON, cssLength, modalRecipe, onDialogEscape } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLDialogAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'
  import IButton from './i-button.svelte'

  /** Every other attribute goes to the `<dialog>`, for example `closedby`: `closerequest` leaves out the dark area, `none` leaves out Escape too. */
  interface Props extends Omit<HTMLDialogAttributes, 'title' | 'open'> {
    open?: boolean
    title?: string | Snippet
    width?: string | number
    centered?: boolean
    fullscreen?: boolean
    /** False leaves the button in the corner out. */
    closable?: boolean
    /** Your own buttons, or false for none. */
    footer?: Snippet | false
    okText?: string
    cancelText?: string
    /** The OK button is busy, and the person cannot close the dialog. */
    confirmLoading?: boolean
    /** OK was pressed. The dialog closes, unless the handler returns false or a promise that gives false: until then the button is busy and the person cannot close the dialog. */
    onok?: () => unknown
    /** Cancel, Escape, the corner or the dark area. `preventDefault()` keeps the dialog open. Not called while OK is busy. */
    oncancel?: (event: Event) => void
  }
  const auto = $props.id()
  let {
    id = auto, open = $bindable(false), title, width = 520, centered = false, fullscreen = false, closable = true, footer, okText, cancelText, confirmLoading = false, onok,
    ontoggle, onclose, oncancel, class: className, children, ...rest
  }: Props = $props()
  const text = getTexts()
  const look = $derived(bemClasses(modalRecipe, { placement: fullscreen ? 'fullscreen' : centered ? 'centered' : 'top' }))
  const parts = $derived(look.parts)
  let dialog = $state<HTMLDialogElement>()
  let busy = $state(false)
  // The outcome of OK is not known yet: closing now would look like a cancel that did not happen.
  const saving = $derived(busy || confirmLoading)
  // How often the dialog has closed: an OK of before that does not close the dialog that was opened again.
  let closes = 0
  behave()

  $effect(() => {
    if (!dialog || open === dialog.open) return
    if (open) dialog.showModal()
    else {
      // Counted here too: the `close` event comes later, and the page may have opened the dialog again by then.
      closes++
      // The page closed it while OK was saving: a dialog that is opened again is not held by that answer.
      busy = false
      dialog.close()
    }
  })
  // The browser lets a page prevent `cancel` once per action of the person and then closes the dialog, so the key itself is taken.
  $effect(() => (dialog && open && saving ? onDialogEscape(dialog, () => {}) : undefined))
  async function confirm() {
    if (busy) return
    busy = true
    const before = closes
    try {
      if ((await onok?.()) !== false && closes === before) dialog?.close('ok')
    } catch {
      // A rejection is the page's way to keep the dialog open, and the page reports its own error.
    } finally {
      if (closes === before) busy = false
    }
  }
</script>

<ispa-dialog>
  <!-- `toggle` tells of a dialog that a command opened. -->
  <dialog
    aria-labelledby={title ? `${id}-title` : undefined}
    {...rest}
    {id}
    class={[look.root, className]}
    bind:this={dialog}
    ontoggle={(event) => {
      open = event.newState === 'open'
      ontoggle?.(event)
    }}
    oncancel={(event) => {
      // A file input inside sends `cancel` too.
      if (saving && event.target === event.currentTarget) event.preventDefault()
      else oncancel?.(event)
    }}
    onclose={(event) => {
      closes++
      // The event of an earlier close can arrive after the page has opened the dialog again.
      open = event.currentTarget.open
      onclose?.(event)
    }}
  >
    <div class={parts.wrap}>
      <div class={parts.layout}>
        <div class={parts.panel} style={fullscreen ? undefined : `width: ${cssLength(width)}`}>
          {#if title}
            <div class={parts.header}><h2 id={`${id}-title`} class={parts.title}>{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}</h2></div>
          {/if}
          <div class={parts.body}>{@render children?.()}</div>
          {#if footer !== false}
            <div class={parts.footer}>
              {#if footer}
                {@render footer()}
              {:else}
                <IButton size="base" disabled={saving} commandfor={id} command="request-close">{cancelText ?? text('ispa.modal.cancel', 'Cancel')}</IButton>
                <IButton size="base" variant="primary" value="ok" loading={saving} onclick={confirm}>{okText ?? text('ispa.modal.ok', 'OK')}</IButton>
              {/if}
            </div>
          {/if}
          <!-- Last, so that the first focus goes to the content. -->
          {#if closable}
            <button type="button" disabled={saving} class={parts.close} aria-label={text('ispa.modal.close', 'Close')} commandfor={id} command="request-close">
              <svg class={parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={CLOSE_ICON} /></svg>
            </button>
          {/if}
        </div>
      </div>
    </div>
  </dialog>
</ispa-dialog>
