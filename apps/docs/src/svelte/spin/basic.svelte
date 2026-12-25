<script lang="ts">
  import { IButton, ISpin } from '@ispa-tech/element-svelte'

  let loading = $state(true)
</script>

<div class="space-y-6 p-6">
  <section class="space-y-3" aria-labelledby="spin-sizes">
    <h2 id="spin-sizes" class="text-sm font-semibold">Alone</h2>
    <div class="flex flex-wrap items-center gap-8">
      <ISpin size="small" />
      <ISpin />
      <ISpin size="large" />
      <ISpin tip="Loading orders" />
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="spin-content">
    <h2 id="spin-content" class="text-sm font-semibold">Over content</h2>
    <ISpin tip="Refreshing" spinning={loading}>
      <div class="bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0 max-w-md">
        <h3 class="text-sm font-semibold">Monthly report</h3>
        <p class="text-sm text-ink-muted">While it loads, the content is dimmed and cannot be used.</p>
        <IButton size="sm" data-testid="inside">Download</IButton>
      </div>
    </ISpin>
    <IButton size="sm" data-testid="toggle" onclick={() => (loading = !loading)}>{loading ? 'Finish loading' : 'Load again'}</IButton>
  </section>
</div>
