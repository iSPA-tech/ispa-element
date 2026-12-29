<script lang="ts">
  import { ISwitch } from '@ispa-tech/element-svelte'

  let on = $state(true)
</script>

<ISwitch bind:checked={on} name="two-step" title="Two-step sign-in" desc="Ask for a code after the password." />
