<script lang="ts">
  import { ITabs } from '@ispa-tech/element-svelte'

  let changes = $state(0)
  let active = $state('profile')
</script>

{#snippet team()}Team <span class="ml-1 rounded-full bg-primary-soft px-1.5 text-xs">3</span>{/snippet}
{#snippet profile()}
  <p data-testid="body-profile" class="text-sm">Profile settings.</p>
  <label class="mt-2 block text-sm">Draft <input class="ml-2 rounded border border-border px-2 py-1" data-testid="draft" /></label>
{/snippet}
{#snippet billing()}<p class="text-sm">Billing settings.</p>{/snippet}
{#snippet security()}<p data-testid="body-security" class="text-sm">Security settings.</p>{/snippet}
{#snippet members()}<p data-testid="body-team" class="text-sm">Team members.</p>{/snippet}
{#snippet overview()}<p class="text-sm">Overview body.</p>{/snippet}
{#snippet details()}<p class="text-sm">Details body.</p>{/snippet}

<div class="space-y-8 p-6">
  <section class="space-y-2" aria-labelledby="tabs-line">
    <h2 id="tabs-line" class="text-sm font-semibold">Line tabs, one disabled</h2>
    <ITabs
      label="Account sections"
      bind:active
      onchange={() => changes++}
      items={[
        { key: 'profile', label: 'Profile', content: profile },
        { key: 'billing', label: 'Billing', content: billing, disabled: true },
        { key: 'security', label: 'Security', content: security },
        { key: 'team', label: team, content: members },
      ]}
    />
    <p class="text-sm text-ink-muted" data-testid="state">Chosen: {active}, changes: {changes}</p>
  </section>

  <section class="space-y-2" aria-labelledby="tabs-card">
    <h2 id="tabs-card" class="text-sm font-semibold">Card tabs, large</h2>
    <ITabs type="card" label="Report views" items={[{ key: 'overview', label: 'Overview', content: overview }, { key: 'details', label: 'Details', content: details }]} />
  </section>
</div>
