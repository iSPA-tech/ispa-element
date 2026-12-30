<script lang="ts">
  import { IInputNumber } from '@ispa-tech/element-svelte'
  let guests = $state(2)
</script>

<IInputNumber bind:value={guests} min={0} max={5} aria-label="Guests" />
