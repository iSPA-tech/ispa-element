<!--
  What it does: Picture of a person, with letters or an icon when there is none or when it fails to load.
  Docs: https://element.ispa.tech/components/avatar
-->
<script module lang="ts">
  /** A group of avatars marks the letters in them, which it styles. */
  export const AVATAR_GROUP = Symbol('avatar-group')
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/avatar.css'
  import { avatarRecipe, bemClasses, watchImage } from '@ispa-tech/element-core'
  import { getContext } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'style' | 'onerror'> {
    src?: string
    alt?: string
    /** `small`, `default`, `large` or a number of pixels. */
    size?: string | number
    /** `circle` or `square`. */
    shape?: string
    /** The picture failed to load. */
    onerror?: () => void
    style?: string
  }
  let { src = '', alt = '', size = 'default', shape, onerror, class: className, style, children, ...rest }: Props = $props()
  const grouped = getContext<boolean | undefined>(AVATAR_GROUP)
  // A picture that fails to load gives way to the letters; a new `src` tries again.
  let failed = $state<string>()
  const picture = $derived(src !== '' && failed !== src)
  // `size="72"` in markup is a string.
  const pixels = $derived(size !== '' && Number.isFinite(Number(size)) ? Math.trunc(Number(size)) : null)
  const look = $derived(bemClasses(avatarRecipe, { size: pixels !== null ? 'pixels' : size === 'pixels' ? undefined : String(size), shape }))
  // A number of pixels is data, so it goes in as a custom property that the compiled rule reads.
  const own = $derived(pixels === null ? style : [`--avatar-size: ${pixels}px; --avatar-font: ${Math.round(pixels / 2)}px`, style].filter(Boolean).join('; '))

  // Also a picture that failed before this component was in the browser.
  const watch = (image: HTMLImageElement) =>
    watchImage(image, (state) => {
      if (state !== 'error') return
      failed = src
      onerror?.()
    })
</script>

<span {...rest} class={[look.root, className]} style={own}>
  {#if picture}
    <img class={look.parts.image} {src} {alt} {@attach watch} />
  {:else}
    <span class={look.parts.fallback} role={alt ? 'img' : undefined} aria-label={alt || undefined} data-part={grouped ? 'fallback' : undefined}>
      {#if children}{@render children()}{:else}<svg class={look.parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z" /></svg>{/if}
    </span>
  {/if}
</span>
