<script lang="ts">
  import { IButton, ICount } from '@ispa-tech/element-svelte'

  const style = 'font-size: 30px; line-height: 36px; font-weight: 600; color: var(--color-ink)'
  let visitors = $state(98765)
  let price = $state(1249.5)
  function next() {
    visitors += 1357
    price += 87.25
  }
  function reset() {
    visitors = 98765
    price = 1249.5
  }
</script>

<div class="space-y-4 p-6">
  <p class="text-sm text-ink-muted">Each digit slides to its new value. Separators stay still, and a new column appears when the number grows.</p>
  <dl class="grid gap-4 sm:grid-cols-2">
    <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
      <dt class="text-sm text-ink-muted">Visitors</dt>
      <dd class="text-3xl font-semibold"><ICount value={visitors} mode="odometer" {style} /></dd>
    </div>
    <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0">
      <dt class="text-sm text-ink-muted">Average order</dt>
      <dd class="text-3xl font-semibold"><ICount value={price} mode="odometer" duration="slow" format={{ style: 'currency', currency: 'USD' }} {style} /></dd>
    </div>
  </dl>
  <div class="flex flex-wrap items-center gap-2">
    <IButton size="sm" variant="primary" onclick={next}>Next reading</IButton>
    <IButton size="sm" onclick={reset}>Reset</IButton>
  </div>
</div>
