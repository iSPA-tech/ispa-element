<script lang="ts">
  import { IRangePicker } from '@ispa-tech/element-svelte'

  let stay = $state<[Date | null, Date | null] | null>([new Date(2026, 11, 10), new Date(2026, 11, 14)])
</script>

<IRangePicker bind:value={stay} name="stay" format="DD/MM/YYYY" aria-label={['Arrival', 'Departure']} />
