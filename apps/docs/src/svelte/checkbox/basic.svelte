<script lang="ts">
  import { onMount } from 'svelte'
  import { ICheckbox, ICheckboxGroup } from '@ispa-tech/element-svelte'

  const days = [
    { value: 'mon', label: 'Monday' },
    { value: 'tue', label: 'Tuesday' },
    { value: 'wed', label: 'Wednesday' },
    { value: 'sun', label: 'Sunday', disabled: true },
  ]
  const enabled = days.filter((day) => !day.disabled).map((day) => day.value)
  let agreed = $state(false)
  let chosen = $state<Array<string | number>>(['mon', 'wed'])
  const all = $derived(chosen.length === enabled.length)
  // "Some of them" is a property of the box: it is set once the page runs.
  let mounted = $state(false)
  onMount(() => (mounted = true))
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="checkbox-single">
    <h2 id="checkbox-single" class="text-sm font-semibold">One box</h2>
    <ICheckbox bind:checked={agreed} data-testid="agree">I agree to the terms</ICheckbox>
    <p class="text-sm text-ink-muted" data-testid="agree-state">Agreed: {agreed}</p>
  </section>

  <section class="space-y-2" aria-labelledby="checkbox-group">
    <h2 id="checkbox-group" class="text-sm font-semibold">A group with select all</h2>
    <ICheckbox bind:checked={() => all, (on) => (chosen = on ? [...enabled] : [])} indeterminate={mounted && chosen.length > 0 && !all} data-testid="all">Every day</ICheckbox>
    <div>
      <ICheckboxGroup aria-labelledby="checkbox-group" name="day" options={days} bind:value={chosen} />
    </div>
    <p class="text-sm text-ink-muted" data-testid="days">{chosen.length ? `Days: ${chosen.join(', ')}` : 'Days:'}</p>
  </section>

  <section class="space-y-2" aria-labelledby="checkbox-states">
    <h2 id="checkbox-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-4">
      <ICheckbox checked disabled>Checked, disabled</ICheckbox>
      <ICheckbox disabled>Disabled</ICheckbox>
      <ICheckbox aria-label="No visible label" />
    </div>
  </section>
</div>
