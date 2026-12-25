<!--
  What it does: Panel with a title and content beside an element, the children. It opens on hover, on focus, with `bind:open` or with a button
  that names it in `popovertarget`. Docs: https://element.ispa.tech/components/popover
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/popover.css'
  import { bemClasses, popoverRecipe, type Placement } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  /** Every other attribute goes to the panel. */
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content'> {
    open?: boolean
    onopenchange?: (open: boolean) => void
    title?: string | Snippet
    content?: string | Snippet
    /** `top`, `bottom-start` and so on. */
    placement?: Placement
    /** What opens it: one name or a list. With `click`, give the panel an `id` and the button `popovertarget` with it. */
    trigger?: 'hover' | 'click' | 'focus' | Array<'hover' | 'focus'>
    /** More classes for the box of the content. */
    contentClass?: string
  }
  const auto = $props.id()
  let { open = $bindable(false), onopenchange, title, content, placement, trigger = 'hover', contentClass, id, ontoggle, class: className, children, ...rest }: Props = $props()
  const { root, parts } = bemClasses(popoverRecipe)
  const click = $derived(trigger === 'click')
  const titleId = $derived(title ? `${id ?? auto}-title` : undefined)
  let panel = $state<HTMLDivElement>()
  behave()

  // The tag places the panel as it opens, so it has to be there first.
  $effect(() => {
    const el = panel
    const want = open
    if (!el) return
    let live = true
    void customElements.whenDefined('ispa-popover').then(() => {
      if (live && el.isConnected && el.matches(':popover-open') !== want) el.togglePopover(want)
    })
    return () => (live = false)
  })
</script>

{#snippet part(value: string | Snippet | undefined)}{#if typeof value === 'string'}{value}{:else}{@render value?.()}{/if}{/snippet}

<ispa-popover trigger={click ? undefined : [trigger].flat().join(' ')} {placement}>
  {@render children?.()}
  <div
    {id}
    popover={click ? '' : 'manual'}
    role="dialog"
    aria-labelledby={titleId}
    {...rest}
    class={[root, className]}
    bind:this={panel}
    ontoggle={(event) => {
      const now = event.newState === 'open'
      if (now !== open) {
        open = now
        onopenchange?.(now)
      }
      ontoggle?.(event)
    }}
  >
    {#if title}<div id={titleId} class={parts.title}>{@render part(title)}</div>{/if}
    <div class={[parts.content, contentClass]}>{@render part(content)}</div>
  </div>
</ispa-popover>
