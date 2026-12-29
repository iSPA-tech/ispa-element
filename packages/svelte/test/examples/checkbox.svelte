<script lang="ts">
  import { ICheckbox } from '@ispa-tech/element-svelte'

  let agreed = $state(true)
</script>

<ICheckbox bind:checked={agreed} name="terms">I agree to the terms</ICheckbox>
