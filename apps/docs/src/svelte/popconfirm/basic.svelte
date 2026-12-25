<script lang="ts">
  import { IBadge, IButton, IPopconfirm } from '@ispa-tech/element-svelte'

  let tags = $state(['Featured', 'Liturgy', 'Youth'])
  let log = $state('Nothing yet')

  function remove(tag: string) {
    tags = tags.filter((one) => one !== tag)
    log = `Deleted ${tag}`
  }
  async function rotate() {
    await new Promise((done) => setTimeout(done, 600))
    log = 'Secret rotated'
  }
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="popconfirm-basic">
    <h2 id="popconfirm-basic" class="text-sm font-semibold">Confirm beside the button</h2>
    <p class="text-sm text-ink-muted">The focus moves to OK, so Enter confirms. Escape closes and returns the focus.</p>
    <ul class="space-y-2 pt-16">
      {#each tags as tag (tag)}
        <li class="flex items-center gap-3">
          <IBadge variant="primary" size="md">{tag}</IBadge>
          <IPopconfirm title={`Delete the tag “${tag}”?`} description="Posts keep their other tags." okText="Delete" cancelText="Keep" danger oncancel={() => (log = `Kept ${tag}`)}>
            <IButton variant="danger" size="sm" aria-label={`Delete ${tag}`} data-tag={tag} onclick={() => remove(tag)}>Delete</IButton>
          </IPopconfirm>
        </li>
      {/each}
    </ul>
  </section>

  <section class="space-y-2" aria-labelledby="popconfirm-async">
    <h2 id="popconfirm-async" class="text-sm font-semibold">A promise keeps OK busy; disabled opens nothing</h2>
    <div class="flex flex-wrap gap-3">
      <IPopconfirm title="Rotate the gateway secret?" placement="bottom-start" onconfirm={rotate}><IButton size="sm">Rotate secret</IButton></IPopconfirm>
      <IPopconfirm title="Never asked" disabled><IButton size="sm" onclick={() => (log = 'Ran without asking')}>Run without asking</IButton></IPopconfirm>
    </div>
    <p class="text-sm text-ink-muted" data-testid="log">Last answer: {log}</p>
  </section>
</div>
