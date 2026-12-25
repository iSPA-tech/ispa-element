<!--
  What it does: How much of a task is done, as a line or a circle.
  Docs: https://element.ispa.tech/components/progress
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/progress.css'
  import '@ispa-tech/element-css/progress-ring.css'
  import { bemClasses, progressRecipe, progressRingRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    percent?: number
    /** `line` or `circle`. */
    type?: string
    /** `normal`, `success` or `exception`. */
    status?: string
    /** Show the percentage. */
    showInfo?: boolean
    /** `default` or `small`. */
    size?: string
    /** `primary`, `success`, `warning`, `danger` or `info`; anything else is ignored. */
    strokeColor?: string
  }
  // The circle is drawn on a 100 by 100 view box: radius 46 leaves room for the 8px stroke.
  const RADIUS = 46
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS
  let { percent = 0, type, status, showInfo = true, size, strokeColor = '', class: className, ...rest }: Props = $props()
  const text = getTexts()
  const value = $derived(Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0)))
  const tone = $derived(
    Object.hasOwn(progressRecipe.variants.tone!, strokeColor)
      ? strokeColor
      : status === 'exception'
        ? 'danger'
        : status === 'success' || value >= 100
          ? 'success'
          : 'primary',
  )
  const circle = $derived(type === 'circle')
  const look = $derived(bemClasses(circle ? progressRingRecipe : progressRecipe, { tone, size }))
  const parts = $derived(look.parts)
</script>

<!-- A page names the bar with `aria-label`; without one, the text does. -->
<div
  role="progressbar"
  aria-valuenow={Math.round(value)}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-label={rest['aria-labelledby'] ? undefined : text('ispa.progress.label', 'Progress')}
  {...rest}
  class={[look.root, className]}
>
  {#if circle}
    <svg class={parts.svg} viewBox="0 0 100 100" aria-hidden="true">
      <circle class={parts.track} cx="50" cy="50" r={RADIUS} stroke-width="8" />
      <circle class={parts.bar} cx="50" cy="50" r={RADIUS} stroke-width="8" stroke-linecap="round" stroke-dasharray={CIRCUMFERENCE} style={`stroke-dashoffset: ${Math.round(CIRCUMFERENCE * (1 - value / 100) * 1000) / 1000}`} />
    </svg>
  {:else}
    <div class={parts.track}><div class={parts.bar} style={`--gap: ${100 - value}%`}></div></div>
  {/if}
  {#if showInfo}<span class={parts.info}>{Math.round(value)}%</span>{/if}
</div>
