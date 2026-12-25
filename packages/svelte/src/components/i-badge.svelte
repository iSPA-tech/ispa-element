<!--
  What it does: Short status label with colour variants, a leading dot and an optional remove button.
  Docs: https://element.ispa.tech/components/badge
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/badge.css'
  import { badgeRecipe, bemClasses } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /** `default`, `secondary`, `primary`, `success`, `warning`, `danger` or `info`. */
    variant?: string
    /** `sm`, `md` or `lg`. */
    size?: string
    dot?: boolean
    /** End with a remove button. */
    dismissible?: boolean
    /** The remove button was pressed. The page takes the badge away; without this handler it goes by itself. */
    ondismiss?: () => void
  }
  let { variant, size, dot = false, dismissible = false, ondismiss, class: className, children, ...rest }: Props = $props()
  const text = getTexts()
  const look = $derived(bemClasses(badgeRecipe, { variant, size, dot: dot && size !== 'lg', 'dot-lg': dot && size === 'lg', dismissible }))
  behave()

  function onDismiss(event: Event) {
    if (!ondismiss) return
    event.preventDefault()
    ondismiss()
  }
</script>

<span {...rest} class={[look.root, className]} {...dismissible ? { 'onispa:dismiss': onDismiss } : {}}>
  {#if dot}<svg class={look.parts.dot} fill="currentColor" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="3" /></svg>{/if}{@render children?.()}{#if dismissible}<button
      type="button"
      class={look.parts.remove}
      aria-label={text('ispa.badge.remove', 'Remove')}
    ><svg class={look.parts['remove-icon']} stroke="currentColor" fill="none" viewBox="0 0 8 8" aria-hidden="true"><path stroke-linecap="round" stroke-width="1.5" d="M1 1l6 6m0-6L1 7" /></svg></button>{/if}
</span>
