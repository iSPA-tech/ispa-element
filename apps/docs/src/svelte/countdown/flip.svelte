<script lang="ts">
  import { ICountdown } from '@ispa-tech/element-svelte'

  const to = '2027-01-04T03:30:00Z'
</script>

<div class="grid max-w-xl gap-8 p-6">
  <ICountdown to={to} look="flip" label="Sale ends" locale="en" />
  <ICountdown to={to} look="flip" units={['hours', 'minutes']} label="Doors open" locale="en" showDate={false} />
</div>
