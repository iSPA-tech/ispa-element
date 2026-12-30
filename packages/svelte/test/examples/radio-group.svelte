<script lang="ts">
  import { IRadioGroup } from '@ispa-tech/element-svelte'
  const options = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]
  let status = $state('draft')
</script>

<IRadioGroup bind:value={status} options={options} aria-label="Status" />
