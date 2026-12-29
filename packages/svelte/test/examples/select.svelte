<script lang="ts">
  import { ISelect } from '@ispa-tech/element-svelte'
  const cities = [{ value: 'hue', label: 'Hue' }, { value: 'hanoi', label: 'Hanoi' }]
  let city = $state('hue')
</script>

<ISelect options={cities} bind:value={city} aria-label="City" />
