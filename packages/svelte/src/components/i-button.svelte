<!--
  What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
  Docs: https://element.ispa.tech/components/button
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/button.css'
  import { bemClasses, buttonRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends HTMLButtonAttributes, Pick<HTMLAnchorAttributes, 'href' | 'target' | 'rel' | 'download'> {
    /** `default`, `primary`, `ghost`, `success`, `warning`, `danger`, `info`, `link`, `text` or `dashed`. */
    variant?: string
    /** `default`, `flat` or `circle`. A `circle` with an `icon` and no children is a real circle; with children it is a pill. */
    shape?: string
    /** `xs`, `sm`, `base`, `md` or `lg`. */
    size?: string
    /** Busy: it keeps the focus and ignores presses. */
    loading?: boolean
    block?: boolean
    /** A destructive action, red in the style of the variant. */
    danger?: boolean
    /** The path of an icon of 24 by 24, or a snippet, before the label. The spinner takes its place while loading. */
    icon?: string | Snippet
  }
  let { variant = 'default', shape, size, loading = false, block, danger, icon, type = 'button', href, disabled, class: className, children, ...rest }: Props = $props()
  const look = $derived(danger && Object.hasOwn(buttonRecipe.variants.look!, `${variant}-danger`) ? `${variant}-danger` : variant)
  const round = $derived(shape === 'circle')
  const classes = $derived(bemClasses(buttonRecipe, { look, size, square: shape === 'flat', round, block, 'icon-only': round && !block && !children }))
  const link = $derived(href !== undefined)
  // A link has no `disabled`: it loses its address.
  const own: Record<string, unknown> = $derived(
    link
      ? { href: disabled ? undefined : href, role: disabled ? 'link' : undefined, 'aria-disabled': disabled || loading ? 'true' : undefined }
      : { type, disabled, 'aria-disabled': loading ? 'true' : undefined },
  )
  behave()
</script>

<svelte:element this={link ? 'a' : 'button'} {...own} aria-busy={loading ? 'true' : undefined} {...rest} class={[classes.root, className]}>
  {#if loading}<span class={classes.parts.spinner} aria-hidden="true"></span>{:else if typeof icon === 'string'}<svg
      class={classes.parts.icon}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    ><path d={icon} /></svg>{:else}{@render icon?.()}{/if}
  {@render children?.()}
</svelte:element>
