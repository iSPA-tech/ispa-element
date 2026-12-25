<script lang="ts">
  import { onMount } from 'svelte'
  import { IButton, IInput, ITimePicker } from '@ispa-tech/element-svelte'

  const sizes = ['xs', 'sm', 'base', 'md', 'lg']
  // The native inputs hold the values; this writes a date the way they do.
  const pad = (n: number) => String(n).padStart(2, '0')
  const time = (date?: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')
  const at = (hours: number, minutes = 0) => new Date(2026, 0, 1, hours, minutes)
  let opens = $state<Date | null>(at(8, 30))
  let clock = $state<Date | null>(at(15))
  // Said once the page runs, as the native inputs are read.
  let mounted = $state(false)
  onMount(() => (mounted = true))
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="tp-time">
    <h2 id="tp-time" class="text-sm font-semibold">A time</h2>
    <ITimePicker allowClear name="opens" bind:value={opens} aria-label="Opens at" />
    <p class="text-sm text-ink-muted"><span>Opens:</span> <output data-testid="opens">{mounted ? time(opens) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="tp-12">
    <h2 id="tp-12" class="text-sm font-semibold">A 12 hour clock, in 15 minute steps</h2>
    <ITimePicker format="h:mm A" name="clock" bind:value={clock} step="900" aria-label="Clock" />
    <p class="text-sm text-ink-muted"><span>Clock:</span> <output data-testid="clock">{mounted ? time(clock) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="tp-states">
    <h2 id="tp-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <ITimePicker style="width: 128px" value={at(8, 30)} step="1" disabled aria-label="Disabled" />
      <ITimePicker style="width: 128px" status="error" aria-label="With an error" />
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="tp-sizes">
    <h2 id="tp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
    {#each sizes as size}
      <div class="flex items-center gap-2" data-row={size}>
        <ITimePicker size={size} style="width: 128px" aria-label={`Time ${size}`} />
        <IInput size={size} style="width: 112px" value={size} aria-label={`Input ${size}`} />
        <IButton size={size}>Save</IButton>
      </div>
    {/each}
  </section>
</div>
