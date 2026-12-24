<script lang="ts">
  import { IRatingSummary } from '@ispa-tech/element-svelte'

  const reviews = { average: 4.6, count: 1234, distribution: { 5: 812, 4: 304, 3: 71, 2: 29, 1: 18 } }
  const style = 'font-size: 16px; line-height: 1.5'
  let picked = $state<number | null>(null)
</script>

<div class="grid gap-10 p-6 sm:grid-cols-2">
  <section class="grid gap-3">
    <h3 class="m-0 text-sm font-semibold text-ink">With reviews</h3>
    <IRatingSummary {...reviews} {style} />
  </section>

  <section class="grid gap-3">
    <h3 class="m-0 text-sm font-semibold text-ink">No reviews yet</h3>
    <IRatingSummary {style} />
  </section>

  <section class="grid gap-3 sm:col-span-2">
    <h3 class="m-0 text-sm font-semibold text-ink">Filter by star</h3>
    <IRatingSummary {...reviews} filterable bind:value={picked} class="max-w-md" {style} />
    <p class="m-0 text-sm text-ink-muted" data-testid="picked">{picked ? `Showing ${picked}-star reviews` : 'Showing all reviews'}</p>
  </section>
</div>
