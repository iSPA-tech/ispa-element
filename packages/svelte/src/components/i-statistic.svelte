<!--
  What it does: A large number with a caption, which counts up when its value changes.
  Docs: https://element.ispa.tech/components/statistic
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/count.css'
  import '@ispa-tech/element-css/statistic.css'
  import { bemClasses, countRecipe, statisticRecipe } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'prefix' | 'children'> {
    /** Caption over the value. */
    title?: string | Snippet
    /** A number is formatted for the locale; any other text is shown as it is. */
    value?: number | string | null
    /** Number of decimals. Left out, the value keeps the decimals it has (three at most). */
    precision?: number
    prefix?: string | Snippet
    suffix?: string | Snippet
    /** Style of the value. */
    valueStyle?: string
    /** BCP 47 locale for the number. */
    locale?: string
  }
  let { title, value = 0, precision, prefix, suffix, valueStyle, locale, class: className, ...rest }: Props = $props()
  const { root, parts } = bemClasses(statisticRecipe)
  const count = bemClasses(countRecipe, { duration: false })
  const n = $derived(value === null || value === '' ? NaN : Number(value))
  // The maximum is written only when it rounds something away.
  const format = $derived(
    precision === undefined
      ? undefined
      : { minimumFractionDigits: precision, ...(Number.isFinite(n) && Number(n.toFixed(precision)) !== n && { maximumFractionDigits: precision }) },
  )
  const shown = $derived(Number.isFinite(n) ? new Intl.NumberFormat(locale ?? 'en-US', format).format(n) : '')
  const written = $derived(format && `{${Object.entries(format).map(([key, digits]) => `"${key}": ${digits}`).join(', ')}}`)
  behave()
</script>

{#snippet part(content: string | Snippet)}{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}{/snippet}

<div {...rest} class={[root, className]}>
  {#if title}<div class={parts.title}>{@render part(title)}</div>{/if}
  <div class={parts.value} style={valueStyle}>
    {#if prefix}<span class={parts.prefix}>{@render part(prefix)}</span>{/if}
    <!-- The tag draws the number. It counts to the new one when `value` changes. -->
    {#if Number.isFinite(n)}<ispa-count class={count.root} value={n} {locale} format={written}>{shown}</ispa-count>{:else}<span class={parts.text}>{value}</span>{/if}
    {#if suffix}<span class={parts.suffix}>{@render part(suffix)}</span>{/if}
  </div>
</div>
