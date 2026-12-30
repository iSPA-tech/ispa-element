<script lang="ts">
  import { ICheckboxGroup } from '@ispa-tech/element-svelte'
  const options = [{ value: 'mon', label: 'Monday' }, { value: 'tue', label: 'Tuesday' }]
  let days = $state(['mon'])
</script>

<ICheckboxGroup bind:value={days} options={options} aria-label="Days" />
