<script lang="ts">
  import { onMount } from 'svelte'
  import { IRangePicker } from '@ispa-tech/element-svelte'

  // The native inputs hold the values; this writes a date the way they do.
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = (date?: Date | null) => (date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '')
  const time = (date?: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')
  type Range = [Date | null, Date | null] | null
  const moment = (date?: Date | null) => (date ? `${day(date)}T${time(date)}` : '')
  const days = (range: Range) => `${day(range?.[0])} to ${day(range?.[1])}`

  let stay = $state<Range>([new Date(2026, 11, 10), new Date(2026, 11, 14)])
  let period = $state<Range>([new Date(2026, 11, 1), new Date(2026, 11, 31)])
  let span = $state<Range>(null)
  const presets: Array<{ value: [Date, Date]; label: string }> = [{ value: [new Date(2026, 11, 1), new Date(2026, 11, 7)], label: 'First week' }]
  // Said once the page runs, as the native inputs are read.
  let mounted = $state(false)
  onMount(() => (mounted = true))
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="rp-dates">
    <h2 id="rp-dates" class="text-sm font-semibold">Two dates</h2>
    <IRangePicker allowClear name="stay" bind:value={stay} />
    <p class="text-sm text-ink-muted"><span>Stay:</span> <output data-testid="stay">{mounted ? days(stay) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="rp-presets">
    <h2 id="rp-presets" class="text-sm font-semibold">With presets</h2>
    <IRangePicker name="period" bind:value={period} list="periods" {presets} aria-label={['Period start', 'Period end']} />
    <p class="text-sm text-ink-muted"><span>Period:</span> <output data-testid="period">{mounted ? days(period) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="rp-time">
    <h2 id="rp-time" class="text-sm font-semibold">With a time</h2>
    <IRangePicker showTime style="width: 384px" name="window" bind:value={span} aria-label={['Window start', 'Window end']} />
    <p class="text-sm text-ink-muted"><span>Window:</span> <output data-testid="window">{mounted ? `${moment(span?.[0])} to ${moment(span?.[1])}` : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="rp-states">
    <h2 id="rp-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <IRangePicker value={[new Date(2026, 11, 10), new Date(2026, 11, 14)]} disabled aria-label={['Disabled start', 'Disabled end']} />
      <IRangePicker status="error" aria-label={['Start with an error', 'End with an error']} />
    </div>
  </section>
</div>
