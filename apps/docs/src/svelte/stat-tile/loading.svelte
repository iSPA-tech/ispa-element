<script lang="ts">
  import { IButton, IStatStrip, IStatTile } from '@ispa-tech/element-svelte'

  let loading = $state(true)
</script>

<div class="space-y-4 p-6">
  <p class="text-sm text-ink-muted">While loading, a block stands in for the value. The label stays, so the layout does not jump.</p>
  <IStatStrip
    cols={3}
    items={[
      { label: 'Orders', value: 1284, delta: 8.1, loading },
      { label: 'Revenue', value: 48500000, format: 'currency' as const, loading },
      { label: 'Waiting for shipment', value: 12, tone: 'warning', loading },
    ]}
  />
  <div class="grid gap-3 sm:grid-cols-2">
    <IStatTile label="Always loading" loading description="The description stays visible" />
    <IStatTile label="Loaded" value={512} description="For comparison" />
  </div>
  <IButton size="sm" onclick={() => (loading = !loading)}>{loading ? 'Show figures' : 'Show loading state'}</IButton>
</div>
