<script lang="ts">
  import { IStatStrip } from '@ispa-tech/element-svelte'
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="band-three">
    <h2 id="band-three" class="text-sm font-semibold">Three columns</h2>
    <IStatStrip
      cols={3}
      items={[
        { label: 'Orders', value: 1284, delta: 8.1 },
        { label: 'Revenue', value: 48500000, format: 'currency' as const, delta: -2.4 },
        { label: 'Waiting for shipment', value: 23, tone: 'warning', badge: 'Ship today' },
      ]}
    />
  </section>

  <section class="space-y-2" aria-labelledby="band-four">
    <h2 id="band-four" class="text-sm font-semibold">Four columns, three tiles</h2>
    <IStatStrip
      cols={4}
      items={[
        { label: 'Refund rate (lower is better)', value: 1.8, format: 'percent' as const, delta: -0.6, reverse: true },
        { label: 'Email quota', value: 940, suffix: '/ 1,000', meter: 94, tone: 'warning' },
        { label: 'Failed payments', value: 7, tone: 'danger', valueTone: 'danger' },
      ]}
    />
  </section>

  <section class="space-y-2" aria-labelledby="band-five">
    <h2 id="band-five" class="text-sm font-semibold">Five columns: on a phone the odd last tile spans the row</h2>
    <IStatStrip
      cols={5}
      items={[
        { label: 'Visitors', value: 98765 },
        { label: 'Sessions', value: 143210 },
        { label: 'Pages per session', value: 2.7, fractionDigits: 1 },
        { label: 'Bounce rate', value: 41.3, format: 'percent' as const },
        { label: 'Open reports', value: 2, href: '/?example=stat-tile/figures', description: 'Open the list' },
      ]}
    />
  </section>

  <section class="space-y-2" aria-labelledby="band-six">
    <h2 id="band-six" class="text-sm font-semibold">Six columns, five tiles</h2>
    <IStatStrip
      items={[
        { label: 'Posts', value: 318 },
        { label: 'Pages', value: 42 },
        { label: 'Comments', value: 1204 },
        { label: 'Members', value: 87 },
        { label: 'Plan', value: 'Business' },
      ]}
    />
  </section>
</div>
