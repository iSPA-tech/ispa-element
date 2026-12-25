<!--
  What it does: How much of a limit is used, as a bar in parts with a legend.
  Docs: https://element.ispa.tech/components/usage-meter
-->
<script module lang="ts">
  export interface IUsageMeterSegment {
    label: string
    value: number
    /** `primary`, `info`, `success`, `warning`, `danger` or `neutral`. Another value, or none, takes the colour of the meter. */
    color?: string
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/usage-meter.css'
  import { bemClasses, usageMeterRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The parts of the bar. */
    segments?: IUsageMeterSegment[]
    /** The limit. */
    max?: number
    /** Written after the numbers, for example `GB`. */
    unit?: string
    /** The share of `max` from which the meter warns, 0 to 1. */
    warnAt?: number
    /** The name of the meter. */
    label?: string
    /** BCP 47 locale for the numbers. */
    locale?: string
  }
  let { segments = [], max = 100, unit = '', warnAt = 0.8, label, locale = 'en-US', class: className, ...rest }: Props = $props()
  const id = $props.id()
  const text = getTexts()
  const number = (n: unknown) => {
    const value = typeof n === 'string' && n.trim() !== '' ? Number(n) : n
    return typeof value === 'number' && Number.isFinite(value) ? value : 0
  }
  const list = $derived(
    (Array.isArray(segments) ? segments : [])
      .filter((s) => s && typeof s === 'object')
      .map((s) => ({ label: String(s.label ?? ''), value: Math.max(0, number(s.value)), color: s.color && Object.hasOwn(usageMeterRecipe.variants.color!, s.color) ? s.color : undefined })),
  )
  const total = $derived(list.reduce((sum, part) => sum + part.value, 0))
  const limit = $derived(Math.max(0, number(max)))
  const threshold = $derived(typeof warnAt === 'number' && Number.isFinite(warnAt) ? Math.min(1, Math.max(0, warnAt)) : 0.8)
  // Past the limit (or with no limit) the shares are taken from the total, so the bar never runs past 100%.
  const base = $derived(Math.max(limit, total))
  const state = $derived(total <= 0 ? 'normal' : limit <= 0 || total >= limit ? 'danger' : total / limit >= threshold ? 'warning' : 'normal')
  const fmt = (n: number) => `${new Intl.NumberFormat(locale).format(n)}${unit ? ` ${unit}` : ''}`
  const used = $derived(text('ispa.usage-meter.used', '{used} of {max} used').replace('{used}', fmt(total)).replace('{max}', fmt(limit)))
  const note = $derived(state === 'danger' ? text('ispa.usage-meter.full', 'Limit reached') : state === 'warning' ? text('ispa.usage-meter.warning', 'Almost at the limit') : '')
  const look = $derived(bemClasses(usageMeterRecipe, { color: false, state: state === 'danger' ? 'over' : state === 'warning' ? 'near' : 'normal' }))
  const parts = $derived(look.parts)
  const bars = $derived(
    list.map((part) => ({
      ...part,
      width: `${base > 0 ? Math.round((part.value / base) * 10000) / 100 : 0}%`,
      classes: bemClasses(usageMeterRecipe, { color: part.color ?? (state === 'normal' ? 'primary' : state), state: false }).parts,
    })),
  )
</script>

<div {...rest} class={[look.root, className]}>
  <div class={parts.header}>
    {#if label}<span id={`${id}-title`} class={parts.label}>{label}</span>{/if}
    <span id={`${id}-used`} class={parts.used}>{used}</span>
  </div>
  <div class={parts.track} role="meter" aria-valuemin="0" aria-valuemax={limit} aria-valuenow={Math.min(total, limit)} aria-valuetext={note ? `${used}. ${note}` : used} aria-labelledby={label ? `${id}-title` : `${id}-used`}>
    {#each bars as bar, index (index)}<span class={bar.classes.segment} style={`width: ${bar.width}`}></span>{/each}
  </div>
  {#if bars.length}
    <ul class={parts.legend}>
      {#each bars as bar, index (index)}
        <li class={parts['legend-item']}>
          <span class={bar.classes.swatch} aria-hidden="true"></span>
          <span class={parts['legend-label']}>{bar.label}</span>
          <span class={parts['legend-value']}>{fmt(bar.value)}</span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if note}
    <p class={parts.status}>
      <svg class={parts['status-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d={state === 'danger'
            ? 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z'
            : 'M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z'}
        />
      </svg>
      <span class={parts.note}>{note}</span>
    </p>
  {/if}
</div>
