<script lang="ts">
  import { ICard } from '@ispa-tech/element-svelte'

  let loading = $state(true)
</script>

{#snippet edit()}<a class="text-primary-ink underline" href="#delivery">Edit</a>{/snippet}

<div class="grid gap-6 p-6 sm:grid-cols-2">
  <ICard data-testid="card" title="Delivery" extra={edit}>
    <p class="text-sm">Ships in two days.</p>
  </ICard>
  <ICard data-testid="card" size="small" title="Small card" extra="Plain extra">
    <p class="text-sm">Tighter bar and body.</p>
  </ICard>
  <ICard data-testid="card" bordered={false} class="shadow-sm">
    <p class="text-sm">No title bar and no outline.</p>
  </ICard>
  <ICard data-testid="card" title="Loading" {loading}>
    <p class="text-sm">Loaded content.</p>
  </ICard>
  <button class="self-start text-sm underline" type="button" onclick={() => (loading = !loading)}>Toggle loading</button>
</div>
