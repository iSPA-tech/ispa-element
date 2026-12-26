<script lang="ts">
  import { ISelect } from '@ispa-tech/element-svelte'

  const statuses = [
    { value: 'draft', label: 'Draft' },
    { value: 'review', label: 'In review' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived', disabled: true },
  ]
  const cities = [
    { label: 'Europe', options: [{ value: '1', label: 'Lisbon' }, { value: '2', label: 'Paris' }] },
    { label: 'South America', options: [{ value: '3', label: 'Lima' }, { value: '4', label: 'São Paulo' }] },
  ]
  const weekdays = [
    { value: 'mon', label: 'Monday' },
    { value: 'tue', label: 'Tuesday' },
    { value: 'wed', label: 'Wednesday' },
    { value: 'thu', label: 'Thursday' },
  ]
  let status = $state('review')
  let city = $state('')
  let days = $state(['mon'])
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="select-single">
    <h2 id="select-single" class="text-sm font-semibold">One value, with clear</h2>
    <ISelect bind:value={status} options={[{ value: '', label: 'Status' }, ...statuses]} allowClear name="status" aria-label="Status" data-testid="status" style="width: 224px" />
    <p class="text-sm text-ink-muted" data-testid="status-value">Status: {status}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-search">
    <h2 id="select-search" class="text-sm font-semibold">Search, with options in groups</h2>
    <ISelect bind:value={city} options={cities} showSearch placeholder="Choose a city" name="city" aria-label="City" data-testid="city" style="width: 224px" />
    <p class="text-sm text-ink-muted" data-testid="city-value">City: {city}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-multiple">
    <h2 id="select-multiple" class="text-sm font-semibold">Several values</h2>
    <ISelect multiple bind:value={days} options={weekdays} showSearch placeholder="Days" name="days" aria-label="Days" data-testid="days" style="width: 320px" />
    <p class="text-sm text-ink-muted" data-testid="days-value">Days: {days.join(', ')}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-states">
    <h2 id="select-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <ISelect value="draft" options={statuses} disabled aria-label="Disabled" style="width: 160px" />
      <ISelect value="draft" options={statuses} status="error" aria-label="With an error" style="width: 160px" />
    </div>
  </section>
</div>
