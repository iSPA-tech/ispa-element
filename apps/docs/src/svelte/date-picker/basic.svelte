<script lang="ts">
  import { onMount } from 'svelte'
  import { IButton, IDatePicker, IInput } from '@ispa-tech/element-svelte'

  const kinds = [{ picker: 'week', hint: 'Week' }, { picker: 'month', hint: 'Month' }, { picker: 'quarter', hint: 'Quarter' }, { picker: 'year', hint: 'Year' }] as const
  const sizes = ['xs', 'sm', 'base', 'md', 'lg']
  // The native inputs hold the values; this writes a date the way they do.
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = (date?: Date | null) => (date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '')
  const time = (date?: Date | null) => (date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '')
  function written(kind: (typeof kinds)[number]['picker'], date?: Date | null) {
    if (!date) return ''
    if (kind === 'year') return String(date.getFullYear())
    if (kind === 'quarter') return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`
    if (kind === 'month') return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
    // A week belongs to the year of its Thursday.
    const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 3 - ((date.getDay() + 6) % 7))
    const first = new Date(thursday.getFullYear(), 0, 1)
    return `${thursday.getFullYear()}-W${pad(Math.floor(Math.round((thursday.getTime() - first.getTime()) / 86_400_000) / 7) + 1)}`
  }

  const presets = [{ value: new Date(2026, 11, 25), label: 'Christmas' }, { value: new Date(2027, 0, 1), label: 'New Year' }]
  // Weekends cannot be chosen.
  const disabledDate = (date: Date) => date.getDay() === 0 || date.getDay() === 6

  let due = $state<Date | null>(new Date(2026, 11, 14))
  let birthday = $state<Date | null>(new Date(2026, 11, 14))
  let workday = $state<Date | null>(new Date(2026, 11, 15))
  let meeting = $state<Date | null>(new Date(2026, 11, 14, 8, 30))
  let holiday = $state<Date | null>(null)
  let others = $state<Record<string, Date | null>>({ week: null, month: null, quarter: null, year: null })
  // Said once the page runs, as the native inputs are read.
  let mounted = $state(false)
  onMount(() => (mounted = true))
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="dp-date">
    <h2 id="dp-date" class="text-sm font-semibold">A date</h2>
    <IDatePicker allowClear name="due" bind:value={due} aria-label="Due date" />
    <p class="text-sm text-ink-muted"><span>Due:</span> <output data-testid="due">{mounted ? day(due) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="dp-format">
    <h2 id="dp-format" class="text-sm font-semibold">Shown as people here write it</h2>
    <IDatePicker format="DD/MM/YYYY" allowClear name="birthday" bind:value={birthday} placeholder="dd/mm/yyyy" aria-label="Birthday" />
    <p class="text-sm text-ink-muted"><span>Birthday:</span> <output data-testid="birthday">{mounted ? day(birthday) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="dp-disabled">
    <h2 id="dp-disabled" class="text-sm font-semibold">Weekends and early days cannot be chosen</h2>
    <IDatePicker rootId="workday" name="workday" bind:value={workday} min="2026-12-10" {disabledDate} aria-label="Working day" />
    <p class="text-sm text-ink-muted"><span>Working day:</span> <output data-testid="workday">{mounted ? day(workday) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="dp-time">
    <h2 id="dp-time" class="text-sm font-semibold">With a time, and presets</h2>
    <IDatePicker showTime style="width: 256px" name="meeting" bind:value={meeting} aria-label="Meeting" />
    <p class="text-sm text-ink-muted"><span>Meeting:</span> <output data-testid="meeting">{mounted && meeting ? `${day(meeting)}T${time(meeting)}` : ''}</output></p>
    <IDatePicker name="holiday" list="holidays" bind:value={holiday} {presets} placeholder="Pick a holiday" aria-label="Holiday" />
    <p class="text-sm text-ink-muted"><span>Holiday:</span> <output data-testid="holiday">{mounted ? day(holiday) : ''}</output></p>
  </section>

  <section class="space-y-2" aria-labelledby="dp-picker">
    <h2 id="dp-picker" class="text-sm font-semibold">Week, month, quarter and year</h2>
    <div class="flex flex-wrap gap-2">
      {#each kinds as { picker, hint }}
        <IDatePicker picker={picker} style="width: 160px" name={picker} bind:value={others[picker]} placeholder={hint} aria-label={hint} />
      {/each}
    </div>
    {#each kinds as { picker, hint }}
      <p class="text-sm text-ink-muted"><span>{hint}:</span> <output data-testid={picker}>{mounted ? written(picker, others[picker]) : ''}</output></p>
    {/each}
  </section>

  <section class="space-y-2" aria-labelledby="dp-states">
    <h2 id="dp-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <IDatePicker style="width: 160px" value={new Date(2026, 11, 14)} disabled aria-label="Disabled" />
      <IDatePicker style="width: 160px" placeholder="With an error" status="error" aria-label="With an error" />
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="dp-sizes">
    <h2 id="dp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
    {#each sizes as size}
      <div class="flex items-center gap-2" data-row={size}>
        <IDatePicker size={size} style="width: 160px" aria-label={`Date ${size}`} />
        <IInput size={size} style="width: 112px" value={size} aria-label={`Input ${size}`} />
        <IButton size={size}>Save</IButton>
      </div>
    {/each}
  </section>
</div>
