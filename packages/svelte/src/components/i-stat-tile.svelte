<!--
  What it does: One key figure with its change, a meter, a badge and a description. It can be a link or a button.
  Docs: https://element.ispa.tech/components/stat-tile
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/stat-tile.css'
  import {
    bemClasses, createCounter, formatStat, recipeValue, safeHref, splitStatUnit, statDelta, statDeltaText, statTileRecipe, watchExpressiveMotion, type Counter,
  } from '@ispa-tech/element-core'
  import { onMount, untrack, type Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onclick'> {
    /** Caption, sentence case, up to two lines. */
    label?: string
    /** Small text under the value. */
    description?: string | Snippet
    /** Main figure. Non-numeric text renders as it is. */
    value?: number | string | null
    /** Change in percent; wins over `previous`. */
    delta?: number | null
    /** Previous-period value; without `delta` the change is derived from it when it is above 0. */
    previous?: number | null
    /** "Lower is better": an increase gets the bad pill. */
    reverse?: boolean
    format?: 'number' | 'currency' | 'percent'
    /** Most decimals shown for a plain number. */
    fractionDigits?: number
    /** ISO 4217 code used when `format` is `currency`. */
    currency?: string
    /** Compact values from one million up; the full value stays in the title attribute. */
    compact?: boolean
    /** Small muted text after the value. */
    suffix?: string
    /** Fill of a thin meter under the value, 0-100. */
    meter?: number | null
    /** Short status chip under the value, coloured by `tone`. */
    badge?: string
    /** `default`, `success`, `warning`, `danger` or `info`; anything else renders as `default`. */
    tone?: string
    /** `success`, `warning` or `danger` colours the value itself; a zero keeps the ink colour. */
    valueTone?: string
    /** A block in place of the value. */
    loading?: boolean
    /** Makes the tile a link. */
    href?: string
    /** Without `href`, makes the tile a button. */
    onclick?: (event: MouseEvent) => void
    /** Drawn under the value, such as a small chart. */
    chart?: Snippet
    /** BCP 47 locale for the numbers. */
    locale?: string
    /** Set by `IStatStrip`: the tile is a cell of its band. */
    cell?: boolean
    /** Set by `IStatStrip`: how the last cell fills its row. */
    span?: string
  }

  const ARROW_UP = 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z'
  const ARROW_DOWN = 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z'

  let {
    label = '', description, value = 0, delta = null, previous = null, reverse, format = 'number', fractionDigits = 0, currency = 'VND', compact = true,
    suffix, meter = null, badge, tone, valueTone, loading, href, onclick, chart, locale = 'en-US', cell = false, span, class: className, ...rest
  }: Props = $props()

  const n = $derived(value === null || value === '' ? NaN : Number(value))
  const numeric = $derived(Number.isNaN(n) ? null : n)
  const amount = $derived(Number.isFinite(numeric) ? numeric : null)
  const write = (of: number | null, short: boolean) => (of === null ? String(value ?? '-') : formatStat(of, { locale, format, fractionDigits, currency }, short))
  const finalText = $derived(write(numeric, compact))
  const fullText = $derived(write(numeric, false))
  // While the figure counts, `moving` holds what is on the screen.
  let moving = $state<number | null>(null)
  const figure = $derived(splitStatUnit(moving === null ? finalText : write(moving, compact)))
  const change = $derived(statDelta(numeric, delta, previous))
  const kind = $derived(!change ? 'delta-flat' : (reverse ? change < 0 : change > 0) ? 'delta-up' : 'delta-down')
  const percent = $derived(typeof meter === 'number' && Number.isFinite(meter) ? Math.min(100, Math.max(0, meter)) : null)
  const link = $derived(safeHref(href))
  const tag = $derived(link ? 'a' : onclick ? 'button' : 'div')
  const picked = $derived(recipeValue(statTileRecipe, 'tone', tone))
  const look = $derived(
    bemClasses(statTileRecipe, {
      frame: cell ? 'cell' : 'card',
      element: link ? 'link' : onclick ? 'button' : 'static',
      tone: picked,
      value: numeric !== 0 && valueTone ? `value-${valueTone}` : 'ink',
      delta: kind,
      span,
      'reset-link': tag === 'a',
      'reset-button': tag === 'button',
      flat: !cell,
    }),
  )
  const parts = $derived(look.parts)

  let root: HTMLElement | undefined
  let counter: Counter | undefined
  let before = untrack(() => amount)
  onMount(() => {
    const made = createCounter({
      value: () => amount,
      element: () => root ?? null,
      duration: () => 'slow',
      // The value is not there while the block shows, so nothing counts then.
      enabled: () => !loading,
      onChange: (shown, animating) => (moving = animating ? shown : null),
    })
    counter = made
    // Under the expressive layer the figure counts up once when the tile first scrolls into view.
    const unwatch = watchExpressiveMotion(() => root ?? null, (on) => on && made.intro())
    return () => {
      unwatch()
      made.stop()
    }
  })
  $effect(() => {
    const next = amount
    if (Object.is(next, before)) return
    untrack(() => counter?.change(next, before))
    before = next
  })
</script>

<svelte:element
  this={tag}
  bind:this={root}
  {...rest}
  {...link ? { href: link } : tag === 'button' ? { type: 'button', onclick } : {}}
  class={[look.root, className]}
>
  <div class={parts.head}>
    <!-- Only for a figure that needs someone; a zero count is never a warning. -->
    {#if numeric !== 0 && (picked === 'warning' || picked === 'danger')}<span class={parts.dot}></span>{/if}
    <span class={parts.label} title={label}>{label}</span>
  </div>
  {#if loading}
    <div class={parts.skeleton} aria-busy="true"><div class={parts['skeleton-block']}></div></div>
  {:else}
    <div class={parts.row}>
      <!-- While a count runs, the visible parts are hidden from a screen reader and the last span holds the final text. -->
      <span class={parts.value} title={finalText === fullText ? undefined : fullText}>
        <!-- A new line between the two would show as a space. -->
        {#if figure.unit && figure.before}<span class={parts['unit-before']} aria-hidden={moving === null ? undefined : 'true'}>{figure.unit}</span>{/if}<span class={parts.figure} aria-hidden={moving === null ? undefined : 'true'}>{figure.main}</span
        >{#if figure.unit && !figure.before}<span class={parts.unit} aria-hidden={moving === null ? undefined : 'true'}>{figure.unit}</span>{/if}
        {#if moving !== null}<span class={parts.final}>{finalText}</span>{/if}
      </span>
      {#if suffix}<span class={parts.suffix}>{suffix}</span>{/if}
      {#if change !== null}
        <span class={parts.delta}>
          {#if change !== 0}<svg class={parts['delta-icon']} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={change > 0 ? ARROW_UP : ARROW_DOWN} /></svg>{/if}{statDeltaText(change, locale)}
        </span>
      {/if}
    </div>
    {@render chart?.()}
    {#if percent !== null}<div class={parts.meter}><span class={parts.fill} style={`width: ${percent}%`}></span></div>{/if}
    {#if badge}<span class={parts.badge}>{badge}</span>{/if}
  {/if}
  {#if description}<div class={parts.description}>{#if typeof description === 'string'}{description}{:else}{@render description()}{/if}</div>{/if}
</svelte:element>
