<!--
  What it does: A button that stays pressed or not, with an icon that fills when pressed and an optional count.
  Docs: https://element.ispa.tech/components/toggle-button
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/toggle-button.css'
  import { bemClasses, toggleButtonRecipe } from '@ispa-tech/element-core'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { behave } from '../behaviour.svelte.ts'

  /** Every attribute goes to the button. */
  interface Props extends Omit<HTMLButtonAttributes, 'type' | 'onchange' | 'children'> {
    pressed?: boolean
    /** The name of the button. It never changes with the state. */
    label?: string
    /** `heart`, `bookmark` or `star`. */
    icon?: string
    /** A number shown after the label. The page owns it. */
    count?: number | null
    /** A save is in flight: presses are ignored and the button is busy. */
    loading?: boolean
    size?: string
    onchange?: (pressed: boolean) => void
  }
  let { pressed = $bindable(), label = '', icon = 'heart', count = null, loading = false, size, onchange, class: className, ...rest }: Props = $props()
  // Outline paths on a 24px grid; the pressed form fills the same path.
  const PATHS: Record<string, string> = {
    heart: 'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.4 4.2 6.7-1.7 4.7-9.2 9.3-9.2 9.3z',
    bookmark: 'M6 3.75h12a.75.75 0 01.75.75v16.5L12 16.5 5.25 21V4.5A.75.75 0 016 3.75z',
    star: 'M12 3.5l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.85L6.65 20.1l1-6L3.3 9.9l6-.9L12 3.5z',
  }
  // Six dots, 60 degrees apart, 10px from the centre.
  const DOTS = [[0, -10], [8.7, -5], [8.7, 5], [0, 10], [-8.7, 5], [-8.7, -5]]
  const shape = $derived(Object.hasOwn(PATHS, icon) ? icon : 'heart')
  const look = $derived(bemClasses(toggleButtonRecipe, { look: rest.disabled ? 'off' : 'default', size, tone: shape === 'heart' ? 'danger' : 'primary', busy: loading }))
  behave()

  // The script turns the button and says the new state.
  function onToggle(event: Event) {
    pressed = (event as CustomEvent<boolean>).detail
    onchange?.(pressed)
  }
</script>

<button {...rest} type="button" class={[look.root, look.parts.button, className]} aria-pressed={pressed ? 'true' : 'false'} aria-busy={loading ? 'true' : undefined} {...{ 'onispa:toggle': onToggle }}>
  <span class={look.parts.icon} aria-hidden="true">
    <svg class={look.parts.glyph} viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d={PATHS[shape]} /></svg>
    {#each DOTS as [x, y]}<span class={look.parts.burst} style={`--dx: ${x}px; --dy: ${y}px`}></span>{/each}
  </span>
  <span class={look.parts.label}>{label}</span>
  {#if count !== null}<span class={look.parts.count}>{count}</span>{/if}
</button>
