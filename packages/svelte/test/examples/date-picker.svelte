<script lang="ts">
  import { IDatePicker } from '@ispa-tech/element-svelte'

  let due = $state<Date | null>(new Date(2026, 11, 14))
</script>

<IDatePicker bind:value={due} name="due" format="DD/MM/YYYY" aria-label="Due date" />
