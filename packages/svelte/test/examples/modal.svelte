<script lang="ts">
  import { IModal } from '@ispa-tech/element-svelte'
  let open = $state(true)
</script>

<IModal bind:open title="Rename the tag" okText="Save">
  <p>The new name is shown at once.</p>
</IModal>
