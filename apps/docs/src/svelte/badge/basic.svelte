<script lang="ts">
  import { IBadge, IButton } from '@ispa-tech/element-svelte'

  const variants = ['default', 'secondary', 'primary', 'success', 'warning', 'danger', 'info']
  const all = ['Read posts', 'Edit posts', 'Publish posts', 'Manage users']
  let permissions = $state(all)
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="badge-variants">
    <h2 id="badge-variants" class="text-sm font-semibold">Variants</h2>
    <p class="flex flex-wrap items-center gap-2">{#each variants as v}<IBadge variant={v}>{v}</IBadge>{/each}</p>
    <p class="flex flex-wrap items-center gap-2">{#each variants as v}<IBadge variant={v} dot>{v}</IBadge>{/each}</p>
  </section>

  <section class="space-y-2" aria-labelledby="badge-sizes">
    <h2 id="badge-sizes" class="text-sm font-semibold">Sizes</h2>
    <p class="flex flex-wrap items-center gap-2">
      <IBadge size="sm" variant="success">Active (sm)</IBadge>
      <IBadge variant="success">Active (md)</IBadge>
      <IBadge size="lg" variant="success">Active (lg)</IBadge>
      <IBadge size="lg" variant="warning" dot>Inactive (lg, dot)</IBadge>
    </p>
  </section>

  <section class="space-y-2" aria-labelledby="badge-remove">
    <h2 id="badge-remove" class="text-sm font-semibold">Removable</h2>
    <p class="text-sm text-ink-muted">The page removes the badge when its button is activated.</p>
    <ul class="flex flex-wrap items-center gap-2" aria-label="Permissions of the Editor role">
      {#each permissions as name (name)}
        <li><IBadge variant="primary" dismissible ondismiss={() => (permissions = permissions.filter((one) => one !== name))}>{name}</IBadge></li>
      {/each}
    </ul>
    <IButton onclick={() => (permissions = all)}>Restore permissions</IButton>
  </section>
</div>
