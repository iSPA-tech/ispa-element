<script lang="ts">
  import { IButton, IStatistic } from '@ispa-tech/element-svelte'

  const card = 'bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'
  let orders = $state(1280)
  let revenue = $state(48500.5)
  // A new `value` counts up from the old one.
  const add = () => {
    orders += 345
    revenue += 12750.25
  }
</script>

<div class="space-y-4 p-6">
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class={card}><IStatistic data-testid="orders" title="Orders" value={orders} /></div>
    <div class={card}><IStatistic title="Revenue" value={revenue} precision={2} prefix="$" /></div>
    <div class={card}><IStatistic title="Conversion" value={12.4} precision={1} suffix="%" valueStyle="color: var(--color-success-ink)" /></div>
    <div class={card}><IStatistic title="Plan" value="Business" /></div>
  </div>
  <div class="flex flex-wrap gap-2">
    <IButton variant="primary" size="sm" data-testid="add" onclick={add}>Add sales</IButton>
    <IButton size="sm" onclick={() => ([orders, revenue] = [1280, 48500.5])}>Reset</IButton>
  </div>
</div>
