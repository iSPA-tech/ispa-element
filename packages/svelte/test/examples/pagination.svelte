<script lang="ts">
  import { IPagination } from '@ispa-tech/element-svelte'
  let current = $state(2)
</script>

<IPagination bind:current total={50} pageSize={10} />
