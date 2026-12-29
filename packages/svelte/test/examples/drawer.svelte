<script lang="ts">
  import { IDrawer } from '@ispa-tech/element-svelte'

  let open = $state(true)
</script>

<IDrawer bind:open title="Edit post" width={480}>
  <p>The page behind waits.</p>
</IDrawer>
