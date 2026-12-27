<script lang="ts">
  import { IInput } from '@ispa-tech/element-svelte'
  let name = $state('Ada')
</script>

<label for="name">Name</label>
<IInput id="name" bind:value={name} />
