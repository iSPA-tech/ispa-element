<script lang="ts">
  import { ITimeRangePicker } from '@ispa-tech/element-svelte'

  let value = $state<[Date, Date] | null>([new Date(2026, 0, 1, 8, 0), new Date(2026, 0, 1, 17, 30)])
</script>

<form action="/behaviour-sent" target="sink">
  <input name="title" aria-label="Title" value="Shift" />
  <ITimeRangePicker bind:value name="shift" format="HH:mm" autoSwap={false} />
  <button type="submit">Save</button>
</form>
