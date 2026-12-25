<!--
  What it does: Small confirmation beside a button or a link, the children. OK lets the press through, so the button does what it does.
  Docs: https://element.ispa.tech/components/popconfirm
-->
<script lang="ts">
  // The tag draws the panel with `popconfirmRecipe`.
  import '../base.ts'
  import '@ispa-tech/element-css/popconfirm.css'
  import type { Placement } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'oncancel'> {
    /** The question. */
    title?: string
    /** One more line under the question. */
    description?: string
    okText?: string
    cancelText?: string
    /** The action of OK destroys something: red. */
    danger?: boolean
    /** A press on the trigger asks nothing. */
    disabled?: boolean
    placement?: Placement
    /** OK was pressed. A promise keeps OK busy; when it fails, or the handler returns false, the press goes no further. */
    onconfirm?: () => unknown
    oncancel?: () => void
  }
  let { title, description, okText, cancelText, danger, disabled, placement, onconfirm, oncancel, children, ...rest }: Props = $props()
  const text = getTexts()
  const own = (key: string) => text(`ispa.popconfirm.${key}`, '') || undefined
  behave()
  function confirm(event: CustomEvent<{ wait: (promise: Promise<unknown>) => void }>) {
    const answer = onconfirm?.()
    if (answer === false) event.preventDefault()
    else if (answer && typeof (answer as PromiseLike<unknown>).then === 'function') event.detail.wait(Promise.resolve(answer))
  }
  const heard = { 'onispa:confirm': confirm, 'onispa:cancel': () => oncancel?.() }
</script>

<ispa-popconfirm
  {...rest}
  question={title ?? own('question')}
  {description}
  ok-text={okText ?? own('ok')}
  cancel-text={cancelText ?? own('cancel')}
  danger={danger ? '' : undefined}
  {placement}
  disabled={disabled ? '' : undefined}
  {...heard}
>{@render children?.()}</ispa-popconfirm>
