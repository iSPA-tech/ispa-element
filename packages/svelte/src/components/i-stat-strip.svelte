<!--
  What it does: A band of stat tiles that share one frame.
  Docs: https://element.ispa.tech/components/stat-tile
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/stat-strip.css'
  import { bemClasses, statStripRecipe } from '@ispa-tech/element-core'
  import type { ComponentProps } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import IStatTile from './i-stat-tile.svelte'

  /** The tiles come as a list: on the server a component cannot count the tiles in its children, and the last one may have to fill its row. */
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The props of each `IStatTile`, with an optional `key`. */
    items: Array<ComponentProps<typeof IStatTile> & { key?: string }>
    /** Columns at the widest breakpoint (2-6); match the number of tiles so no empty cell shows. */
    cols?: number
    /** BCP 47 locale for the numbers of the tiles; a tile's own wins. */
    locale?: string
  }
  let { items, cols = 6, locale, class: className, ...rest }: Props = $props()
  const count = $derived([2, 3, 4, 5, 6].includes(cols) ? cols : 6)
  const look = $derived(bemClasses(statStripRecipe, { cols: `cols-${count}` }))
  // On the two-column layout an odd last tile spans both columns, so no empty cell is left in the band.
  const last = $derived(items.length % 2 && count >= 4 ? (count === 4 ? 'span-to-lg' : 'span-to-sm') : 'no-span')
</script>

<div {...rest} class={[look.root, className]}>
  {#each items as { key, ...item }, index (key ?? index)}
    <IStatTile {locale} {...item} cell span={index === items.length - 1 ? last : 'no-span'} />
  {/each}
</div>
