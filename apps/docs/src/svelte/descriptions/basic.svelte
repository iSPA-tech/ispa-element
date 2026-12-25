<script lang="ts">
  import { IDescriptions } from '@ispa-tech/element-svelte'

  const person = [
    { label: 'Name', value: 'Nguyen Van Linh' },
    { label: 'City', value: 'Hue' },
    { label: 'Phone', value: '0905 000 111' },
    { label: 'Address', value: '12 Le Loi, Phu Hoi ward, Hue city', span: 2 },
    { label: 'Status', value: 'Active' },
  ]
  const plan = [
    { label: 'Plan', value: 'Pro' },
    { label: 'Seats', value: 10 },
    { label: 'Notes', value: 'Billed yearly. The invoice is sent to the owner on the first of the month.' },
  ]
</script>

<div class="space-y-8 p-6">
  <section class="space-y-2" aria-labelledby="descriptions-plain">
    <h2 id="descriptions-plain" class="text-sm font-semibold">Plain, responsive columns</h2>
    <IDescriptions items={person} />
  </section>

  <section class="space-y-2" aria-labelledby="descriptions-bordered">
    <h2 id="descriptions-bordered" class="text-sm font-semibold">Bordered, small</h2>
    <IDescriptions items={plan} column={2} bordered size="small" />
  </section>
</div>
