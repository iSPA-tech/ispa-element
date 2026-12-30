<script lang="ts">
  import { IDatePicker, IRangePicker } from '@ispa-tech/element-svelte'

  let due = $state<Date | null>(new Date(2026, 0, 15))
  let stay = $state<[Date | null, Date | null] | null>([new Date(2026, 0, 10, 8), new Date(2026, 0, 20, 17)])
</script>

<form action="/behaviour-sent" target="sink">
  <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
  <p><IDatePicker bind:value={due} name="due" format="DD/MM/YYYY" aria-label="Due" /></p>
  <p><IRangePicker bind:value={stay} name="stay" showTime /></p>
  <p style="margin-top: 28rem">Plain text</p>
</form>
