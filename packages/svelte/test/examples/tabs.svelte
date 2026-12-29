<script lang="ts">
  import { ITabs } from '@ispa-tech/element-svelte'

  const items = [{ key: 'overview', label: 'Overview', content: 'Overview body.' }, { key: 'details', label: 'Details', content: 'Details body.' }]
</script>

<ITabs {items} active="details" label="Report" />
