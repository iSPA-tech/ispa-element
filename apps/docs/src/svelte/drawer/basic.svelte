<script lang="ts">
  import { IButton, IDrawer, IInput } from '@ispa-tech/element-svelte'

  let edit = $state(false)
  let navigation = $state(false)
  let activity = $state(false)
  let title = $state('Spring retreat')
  let log = $state('Nothing yet')
</script>

{#snippet help()}<IButton size="xs">Help</IButton>{/snippet}
{#snippet actions()}
  <div class="flex justify-end gap-2">
    <IButton size="base" onclick={() => (edit = false)}>Cancel</IButton>
    <IButton size="base" variant="primary" onclick={() => (edit = false)}>Save</IButton>
  </div>
{/snippet}

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="drawer-basic">
    <h2 id="drawer-basic" class="text-sm font-semibold">Edit in a panel from the right</h2>
    <p class="text-sm text-ink-muted">The close button, Escape and the dark area all emit close; the page decides whether to close.</p>
    <div class="flex flex-wrap items-center gap-3">
      <IButton size="sm" onclick={() => (edit = true)}>Edit post</IButton>
      <IButton size="sm" onclick={() => (navigation = true)}>Navigation</IButton>
      <IButton size="sm" onclick={() => (activity = true)}>Activity</IButton>
    </div>
    <p class="text-sm text-ink-muted" data-testid="log">Last event: {log}</p>
  </section>
</div>

<IDrawer bind:open={edit} title="Edit post" width={480} extra={help} footer={actions} onclose={() => (log = 'Edit settled')}>
  <label class="block text-sm" for="post-title">Title</label>
  <IInput id="post-title" bind:value={title} />
</IDrawer>

<IDrawer bind:open={navigation} title="Navigation" placement="left" width={280} closedby="closerequest">
  <ul class="space-y-2 text-sm"><li>Posts</li><li>Media</li><li>Settings</li></ul>
</IDrawer>

<IDrawer bind:open={activity} title="Activity" placement="bottom" height={260} closedby="none">
  <p class="text-sm">Escape does not close this one; use the close button.</p>
</IDrawer>
