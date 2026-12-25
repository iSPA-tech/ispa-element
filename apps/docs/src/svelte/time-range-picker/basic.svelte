<script lang="ts">
  import { onMount } from 'svelte'
  import { ITimeRangePicker } from '@ispa-tech/element-svelte'

  // The native inputs hold the values; this writes a date the way they do.
  const pad = (n: number) => String(n).padStart(2, '0')
  const time = (date?: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')
  type Range = [Date | null, Date | null] | null
  const at = (hours: number, minutes = 0) => new Date(2026, 0, 1, hours, minutes)
  const written = (range: Range) => `${time(range?.[0])} to ${time(range?.[1])}`

  let hours = $state<Range>([at(8, 30), at(17, 30)])
  let shift = $state<Range>(null)
  // Said once the page runs, as the native inputs are read.
  let mounted = $state(false)
  onMount(() => (mounted = true))
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="trp-value">
    <h2 id="trp-value" class="text-sm font-semibold">With a value</h2>
    <ITimeRangePicker allowClear name="hours" bind:value={hours} aria-label={['Opens at', 'Closes at']} />
    <p class="text-sm text-ink-muted"><span>Hours:</span> <output data-testid="hours">{mounted ? written(hours) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="trp-empty">
    <h2 id="trp-empty" class="text-sm font-semibold">From empty</h2>
    <ITimeRangePicker name="shift" bind:value={shift} aria-label={['Shift starts', 'Shift ends']} />
    <p class="text-sm text-ink-muted"><span>Shift:</span> <output data-testid="shift">{mounted ? written(shift) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="trp-states">
    <h2 id="trp-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <ITimeRangePicker value={[at(8), at(17)]} step="1" disabled aria-label={['Disabled start', 'Disabled end']} />
      <ITimeRangePicker status="error" aria-label={['Start with an error', 'End with an error']} />
    </div>
  </section>
</div>
