<script lang="ts">
  import { IRate } from '@ispa-tech/element-svelte'

  let score = $state(3)
  let half = $state(2.5)
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="rate-input">
    <h2 id="rate-input" class="text-sm font-semibold">Give a score</h2>
    <IRate name="score" bind:value={score} aria-labelledby="rate-input" style="font-size: 20px" />
    <p class="text-sm text-ink-muted" data-testid="score-value">Score: {score}</p>
  </section>

  <section class="space-y-2" aria-labelledby="rate-half">
    <h2 id="rate-half" class="text-sm font-semibold">Half stars, and no clearing</h2>
    <IRate name="half" bind:value={half} allowHalf allowClear={false} aria-labelledby="rate-half" style="font-size: 20px" />
    <p class="text-sm text-ink-muted" data-testid="half-value">Half: {half}</p>
  </section>

  <section class="space-y-2" aria-labelledby="rate-read">
    <h2 id="rate-read" class="text-sm font-semibold">Read only, at three sizes</h2>
    <div class="flex flex-wrap items-center gap-4" data-testid="read">
      <IRate value={4.5} allowHalf disabled style="font-size: 16px" />
      <IRate value={3} disabled style="font-size: 14px" />
      <IRate value={1} count={3} disabled style="font-size: 12px" />
    </div>
  </section>
</div>
