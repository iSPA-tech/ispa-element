<script lang="ts">
  import { IButton, IEmpty } from '@ispa-tech/element-svelte'
</script>

<IEmpty title="No orders yet" description="New orders show up here.">
  {#snippet action()}<IButton variant="primary">Create an order</IButton>{/snippet}
</IEmpty>
