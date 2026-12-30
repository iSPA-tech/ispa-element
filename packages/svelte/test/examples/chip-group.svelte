<script lang="ts">
  import { IChipGroup } from '@ispa-tech/element-svelte'
  const options = [{ value: 'cafe', label: 'Café', count: 12 }, { value: 'park', label: 'Park', count: 4 }]
  let kinds = $state(['cafe'])
</script>

<IChipGroup bind:value={kinds} options={options} multiple label="Kind of place" />
