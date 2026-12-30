import { onRestored } from '@ispa-tech/element-core'
import { onMount, untrack } from 'svelte'

/** A tag of `@ispa-tech/element-html`, as soon as its script is there. */
export type Tag = HTMLElement & { refresh?: () => void }

/**
 * The script of `@ispa-tech/element-html`, for a component with one of its tags or with a button that it answers. It comes when the component is on the page:
 * a tag changes the markup inside it, which must not happen while Svelte still takes over the HTML of the server.
 */
export const behave = (): void => onMount(() => void import('@ispa-tech/element-html'))

/**
 * Take over what a browser puts into the native controls in `root` when it opens the page again: it does so without an event, so `bind:` does not hear
 * of it. `read` writes the value of the control to the value of the component. What is there before Svelte starts, `bind:` reads by itself.
 */
export const restored = (root: () => Element | undefined, read: () => void): void =>
  onMount(() => {
    const el = root()
    return el && onRestored(el, read)
  })

/**
 * Keep a tag in step with the page. The value stands in the native control, and the tag shows what it finds there: it looks again when the page gives
 * another value, and when `markup` (the options, the limits) changes. What a person chose in the tag is on the screen already: `input` and `change` tell of
 * it, and for a tag with an event of its own the component calls the function it gets back, after it took the new value over.
 */
export function keepInStep(tag: () => Tag | undefined, value: () => unknown, markup?: () => unknown): () => void {
  let shown: unknown = {}
  const note = () => (shown = untrack(value))
  $effect(() => {
    const el = tag()
    if (!el) return
    el.addEventListener('input', note)
    el.addEventListener('change', note)
    return () => {
      el.removeEventListener('input', note)
      el.removeEventListener('change', note)
    }
  })
  $effect(() => {
    const now = value()
    if (now === shown) return
    shown = now
    tag()?.refresh?.()
  })
  if (markup)
    $effect(() => {
      void markup()
      tag()?.refresh?.()
    })
  return note
}
