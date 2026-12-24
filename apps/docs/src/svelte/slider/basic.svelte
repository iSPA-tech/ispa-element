<script lang="ts">
  import { ISlider } from '@ispa-tech/element-svelte'

  let scale = $state(3)
  let volume = $state(40)
  let done = $state('')
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="sl-scale">
    <h2 id="sl-scale" class="text-sm font-semibold">A scale from 1 to 5</h2>
    <ISlider min="1" max="5" bind:value={scale} aria-labelledby="sl-scale" data-testid="scale" />
    <p class="text-sm text-ink-muted" data-testid="scale-value">Answer: {scale}</p>
  </section>

  <section class="space-y-2" aria-labelledby="sl-volume">
    <h2 id="sl-volume" class="text-sm font-semibold">Steps of 10, and afterChange</h2>
    <ISlider step="10" bind:value={volume} onchange={(event) => (done = event.currentTarget.value)} aria-labelledby="sl-volume" data-testid="volume" />
    <p class="text-sm text-ink-muted" data-testid="volume-value">Volume: {volume}</p>
    <p class="text-sm text-ink-muted" data-testid="volume-done">{done ? `Finished at: ${done}` : 'Finished at:'}</p>
  </section>

  <section class="space-y-2" aria-labelledby="sl-off">
    <h2 id="sl-off" class="text-sm font-semibold">Disabled</h2>
    <ISlider value="70" disabled aria-labelledby="sl-off" data-testid="off" />
  </section>
</div>
