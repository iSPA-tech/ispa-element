<!--
  What it does: Pairs of a label and a value, in columns.
  Docs: https://element.ispa.tech/components/descriptions
-->
<script module lang="ts">
  import type { Snippet } from 'svelte'

  /** `xs` is under 576px, `sm` from 576px, `md` 768px, `lg` 992px, `xl` 1200px and `xxl` 1600px. */
  export type DescriptionsColumns = Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>
  export interface IDescriptionsItem {
    key?: string
    label?: string | Snippet
    value?: string | number | Snippet
    /** How many columns the pair takes. */
    span?: number
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/descriptions.css'
  import { bemClasses, descriptionRows, descriptionsRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    items?: IDescriptionsItem[]
    /** A number, or a number for each screen width. */
    column?: number | DescriptionsColumns
    bordered?: boolean
    /** `default`, `middle` or `small`. */
    size?: string
  }
  // From the widest to the narrowest: the first that matches and has a value wins.
  const SCREENS = [['xxl', 1600], ['xl', 1200], ['lg', 992], ['md', 768], ['sm', 576], ['xs', 0]] as const
  let { items = [], column = { md: 3, sm: 2, xs: 1 }, bordered = false, size, class: className, ...rest }: Props = $props()
  const look = $derived(bemClasses(descriptionsRecipe, { size, frame: bordered ? 'bordered' : 'plain' }))
  const parts = $derived(look.parts)
  // The server cannot know the width, so it draws 3 columns for a number per width, as React does.
  let fitting = $state(3)
  const columns = $derived(typeof column === 'number' ? Math.max(1, Math.trunc(column) || 1) : fitting)
  const rows = $derived(descriptionRows(items, columns, (item) => item.span))

  $effect(() => {
    if (typeof column === 'number') return
    const wanted = column
    const fit = () => {
      const found = SCREENS.find(([name, from]) => wanted[name] && (from === 0 || matchMedia(`(min-width: ${from}px)`).matches))
      fitting = found ? wanted[found[0]]! : 1
    }
    const queries = SCREENS.filter(([, from]) => from > 0).map(([, from]) => matchMedia(`(min-width: ${from}px)`))
    fit()
    for (const query of queries) query.addEventListener('change', fit)
    return () => queries.forEach((query) => query.removeEventListener('change', fit))
  })
</script>

{#snippet part(content: string | number | Snippet | undefined)}{#if typeof content === 'function'}{@render content()}{:else}{content}{/if}{/snippet}

<div {...rest} class={[look.root, className]}>
  <table class={parts.table}>
    <tbody>
      {#each rows as row, r (r)}
        <tr class={parts.row}>
          {#each row as { item, span }, i (item.key ?? i)}
            {#if bordered}
              <th scope="row" class={parts.head}>{@render part(item.label)}</th>
              <td colspan={span * 2 - 1} class={parts.cell}>{@render part(item.value)}</td>
            {:else}
              <td colspan={span} class={parts.item}>
                <div class={parts.pair}>
                  {#if item.label !== undefined && item.label !== ''}<span class={parts.label}>{@render part(item.label)}</span>{/if}
                  <span class={parts.value}>{@render part(item.value)}</span>
                </div>
              </td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
