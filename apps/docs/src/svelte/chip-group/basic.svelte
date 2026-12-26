<script lang="ts">
  import { IChipGroup } from '@ispa-tech/element-svelte'

  const places = [
    { value: 'church', label: 'Church', count: 12 },
    { value: 'shrine', label: 'Shrine', count: 4 },
    { value: 'chapel', label: 'Chapel' },
    { value: 'cathedral', label: 'Cathedral', disabled: true },
  ]
  const deaneries = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Deanery ${i + 1}` }))
  let types = $state(['church'])
  let sort = $state('near')
</script>

<div class="max-w-xl space-y-6 p-6">
  <form method="get" action="/search" class="space-y-4" onsubmit={(event) => event.preventDefault()}>
    <IChipGroup label="Type of place" multiple name="type" options={places} bind:value={types} />
    <IChipGroup label="Sort by" size="sm" name="sort" options={[{ value: 'near', label: 'Near me' }, { value: 'name', label: 'Name A-Z' }]} bind:value={sort} />
    <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Filter</button>
  </form>
  <IChipGroup label="Deanery" hideLabel wrap={false} name="deanery" options={deaneries} value={0} />
  <p class="text-sm text-ink" data-testid="out">{types.join(',')} | {sort}</p>
</div>
