<script lang="ts">
  import { IButton } from '@ispa-tech/element-svelte'

  const check = 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z'
  let publishing = $state(false)
</script>

<div class="space-y-4 p-6">
  <p class="text-sm text-ink-muted">
    A loading button is busy: it ignores presses and keeps the focus. The spinner takes the place of the icon slot.
  </p>
  <div class="flex flex-wrap items-center gap-2">
    <IButton size="sm" loading>Saving</IButton>
    <IButton size="sm" variant="primary" loading>Saving</IButton>
    <IButton size="md" variant="danger" loading>Deleting</IButton>
    <IButton size="lg" variant="primary" loading>Publishing</IButton>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <IButton size="sm" variant="primary" loading={publishing} icon={check} onclick={() => (publishing = true)}>Publish</IButton>
    <IButton size="sm" disabled={!publishing} onclick={() => (publishing = false)}>Cancel publishing</IButton>
  </div>
</div>
