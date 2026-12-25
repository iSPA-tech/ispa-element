<!--
  What it does: A grid of thumbnails that open the large picture over the page, with arrow keys, swipe and zoom. Without the script the
  thumbnails are links to the pictures. Docs: https://element.ispa.tech/components/lightbox
-->
<script module lang="ts">
  export interface ILightboxItem {
    src: string
    thumb?: string
    alt: string
    caption?: string
    width?: number
    height?: number
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/lightbox.css'
  import { bemClasses, lightboxRecipe, safeHref } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onclose'> {
    items: ILightboxItem[]
    /** Thumbnails per row from the small breakpoint: 2, 3 or 4. */
    columns?: number
    /** Shape of every thumbnail, such as `4/3`. */
    ratio?: string
    /** A `style` for the grid, for example its width. */
    gridStyle?: string
    onopen?: () => void
    onclose?: () => void
  }
  let { items, columns = 3, ratio = '4/3', gridStyle, onopen, onclose, class: className, ...rest }: Props = $props()
  const { root } = bemClasses(lightboxRecipe, { columns: false, zoom: false })
  const parts = $derived(bemClasses(lightboxRecipe, { columns: `cols-${columns}`, zoom: false }).parts)
  const shape = $derived(/^[0-9.]+\s*\/\s*[0-9.]+$/.test(ratio) ? ratio : '4/3')
  // A `data:` picture keeps its link, without which the keyboard cannot reach the thumbnail.
  const fileHref = (src: string) => safeHref(src) ?? (/^\s*data:image\//i.test(src) ? src : undefined)
  behave()
  const heard = { 'onispa:open': () => onopen?.(), 'onispa:close': () => onclose?.() }
</script>

<ispa-lightbox {...rest} class={[root, className]} {...heard}>
  <div class={parts.grid} style={gridStyle}>
    {#each items as item}
      <a class={parts.thumbnail} href={fileHref(item.src)} data-caption={item.caption} style={`aspect-ratio: ${shape}`}>
        <img class={parts.thumb} src={item.thumb || item.src} alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
      </a>
    {/each}
  </div>
</ispa-lightbox>
