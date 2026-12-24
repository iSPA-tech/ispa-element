<script lang="ts">
  import { IButton, ICount } from '@ispa-tech/element-svelte'

  const style = 'font-size: 24px; line-height: 32px; font-weight: 600; color: var(--color-ink); font-variant-numeric: tabular-nums'
  const start: Array<number | null> = [1280, 48500000, 0.124]
  let now = $state([...start])
  const add = () => (now = [(now[0] ?? 0) + 345, now[1]! + 12750000, Math.min(1, now[2]! + 0.031)])
</script>

<div class="space-y-4 p-6">
  <p class="text-sm text-ink-muted">The number counts to a new value when it changes. It does not count on first render.</p>
  <dl class="grid gap-4 sm:grid-cols-3">
    <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
      <dt class="text-sm text-ink-muted">Orders</dt>
      <dd class="text-2xl font-semibold tabular-nums"><ICount value={now[0]} {style} /></dd>
    </div>
    <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
      <dt class="text-sm text-ink-muted">Revenue</dt>
      <dd class="text-2xl font-semibold tabular-nums"><ICount value={now[1]} format={{ style: 'currency', currency: 'VND' }} duration="slower" {style} /></dd>
    </div>
    <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
      <dt class="text-sm text-ink-muted">Conversion</dt>
      <dd class="text-2xl font-semibold tabular-nums"><ICount value={now[2]} format={{ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }} {style} /></dd>
    </div>
  </dl>
  <div class="flex flex-wrap items-center gap-2">
    <IButton size="sm" variant="primary" onclick={add}>Add sales</IButton>
    <IButton size="sm" onclick={() => (now = [...start])}>Reset</IButton>
    <IButton size="sm" variant="ghost" onclick={() => (now = [null, now[1]!, now[2]!])}>Clear orders</IButton>
  </div>
</div>
