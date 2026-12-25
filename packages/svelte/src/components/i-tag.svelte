<!--
  What it does: A small label for a state or a category, which can be closed.
  Docs: https://element.ispa.tech/components/tag
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/tag.css'
  import { bemClasses, CLOSE_ICON, tagFill, tagRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'style' | 'onclose'> {
    /** A state name, a palette name, an opaque hex or rgb colour (`#1e3a8a`), or `none` for a class of your own. */
    color?: string
    /** End with a close button. */
    closable?: boolean
    bordered?: boolean
    icon?: Snippet
    /** Shown or not. The close button sets it to false. */
    open?: boolean
    /** The close button was pressed. The tag hides itself unless this calls `preventDefault`. */
    onclose?: (event: Event) => void
    style?: string
  }
  let { color = 'default', closable, bordered = true, icon, open = $bindable(true), onclose, class: className, style, children, ...rest }: Props = $props()
  const text = getTexts()
  const fill = $derived(Object.hasOwn(tagRecipe.variants.tone!, color) ? null : tagFill(color))
  const look = $derived(bemClasses(tagRecipe, { tone: fill ? false : color, borderless: !bordered }))
  const own = $derived(fill ? [`background-color: ${fill.backgroundColor}; border-color: ${fill.borderColor}; color: ${fill.color}`, style].filter(Boolean).join('; ') : style)
  behave()

  let root = $state<HTMLElement>()
  function onDismiss(event: Event) {
    onclose?.(event)
    if (event.defaultPrevented) return
    event.preventDefault()
    // The button goes away with the tag, so the focus moves to the close button of the tag beside it.
    if (root?.contains(document.activeElement)) {
      const beside = (el: Element | null | undefined) => el?.querySelector<HTMLElement>(`.${tagRecipe.block}__close`)
      ;(beside(root.nextElementSibling) ?? beside(root.previousElementSibling))?.focus()
    }
    open = false
  }
</script>

{#if open}
  <span bind:this={root} {...rest} class={[look.root, className]} style={own} {...closable ? { 'onispa:dismiss': onDismiss } : {}}>
    {@render icon?.()}{@render children?.()}{#if closable}<button type="button" class={look.parts.close} aria-label={text('ispa.tag.close', 'Close')}><svg class={look.parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d={CLOSE_ICON} /></svg></button>{/if}
  </span>
{/if}
