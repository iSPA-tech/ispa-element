<script lang="ts">
  import { IAttentionStrip, IButton } from '@ispa-tech/element-svelte'

  const items = [
    { key: 'backups', count: true, label: 'Backups failing', description: 'The last successful backup is three days old.', tone: 'danger', primary: true, action: 'Check backups', href: '/?example=stat-tile/basic' },
    { key: 'orders', count: 27, label: 'Orders in progress', action: 'Open orders', href: '/?example=stat-tile/strip' },
    { key: 'posts', count: 12, label: 'Posts awaiting review', href: '/?example=button/variants' },
    { key: 'comments', count: 4, label: 'Comments awaiting review', href: '/?example=count/countup' },
    { key: 'tokens', count: 2, label: 'Tokens never expire', href: '/?example=icon/basic' },
  ]
  // A panel without items goes away.
  let handled = $state(false)
</script>

<div class="space-y-4 p-6">
  <IAttentionStrip items={handled ? [] : items} />

  <section class="space-y-2" aria-labelledby="attention-max">
    <h2 id="attention-max" class="text-sm font-semibold">Capped at two rows with max</h2>
    <IAttentionStrip {items} max={2} />
  </section>
  <IButton size="sm" onclick={() => (handled = !handled)}>{handled ? 'Bring the items back' : 'Handle everything'}</IButton>
</div>
