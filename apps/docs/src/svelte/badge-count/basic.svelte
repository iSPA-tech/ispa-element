<script lang="ts">
  import { IBadgeCount, IButton } from '@ispa-tech/element-svelte'

  const statuses = [['success', 'Enabled'], ['processing', 'Running'], ['warning', 'Degraded'], ['error', 'Stopped'], ['default', 'Off']]
  let unread = $state(8)
</script>

<div class="space-y-6 p-6">
  <section class="space-y-3" aria-labelledby="badge-count-corner">
    <h2 id="badge-count-corner" class="text-sm font-semibold">On a corner</h2>
    <div class="flex flex-wrap items-center gap-8 pt-2">
      <IBadgeCount count={unread}><IButton size="md" aria-label="Inbox, unread">Inbox</IButton></IBadgeCount>
      <IBadgeCount count={100}><IButton size="md">Comments</IButton></IBadgeCount>
      <IBadgeCount count={1000} overflowCount={999}><IButton size="md">Orders</IButton></IBadgeCount>
      <IBadgeCount count={0} showZero><IButton size="md">Drafts</IButton></IBadgeCount>
      <IBadgeCount dot><IButton size="md">Updates</IButton></IBadgeCount>
    </div>
    <div class="flex flex-wrap gap-2">
      <IButton size="sm" onclick={() => (unread += 95)}>Add 95 unread</IButton>
      <IButton size="sm" variant="ghost" onclick={() => (unread = 0)}>Mark all read</IButton>
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="badge-count-inline">
    <h2 id="badge-count-inline" class="text-sm font-semibold">Alone, and as a status</h2>
    <div class="flex flex-wrap items-center gap-6">
      <span class="text-sm">Waiting <IBadgeCount count={5} /></span>
      {#each statuses as [status, text] (status)}<IBadgeCount {status} {text} />{/each}
    </div>
  </section>
</div>
