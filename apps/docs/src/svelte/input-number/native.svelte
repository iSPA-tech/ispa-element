<script lang="ts">
  import { IInputNumber } from '@ispa-tech/element-svelte'

  const sizes = ['xs', 'sm', 'base', 'md', 'lg']
  let quantity = $state<number | null>(3)
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="number-basic">
    <h2 id="number-basic" class="text-sm font-semibold">Limits and step</h2>
    <IInputNumber bind:value={quantity} min="1" max="10" aria-label="Quantity" data-testid="quantity" />
    <p class="text-sm text-ink-muted" data-testid="quantity-value">Quantity: {quantity}</p>
  </section>

  <section class="space-y-2" aria-labelledby="number-format">
    <h2 id="number-format" class="text-sm font-semibold">Unit after the number</h2>
    <IInputNumber value={12} aria-label="Weight" addonAfter="kg" style="width: 144px" />
  </section>

  <section class="space-y-2" aria-labelledby="number-states">
    <h2 id="number-states" class="text-sm font-semibold">States</h2>
    <IInputNumber value={5} disabled aria-label="Disabled" />
    <IInputNumber value={99} status="error" aria-label="With an error" />
  </section>

  <section class="space-y-2" aria-labelledby="number-sizes">
    <h2 id="number-sizes" class="text-sm font-semibold">Sizes</h2>
    <div class="flex flex-wrap items-center gap-2">
      {#each sizes as size}
        <IInputNumber size={size} value={1} aria-label={`Size ${size}`} />
      {/each}
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="number-stepper">
    <h2 id="number-stepper" class="text-sm font-semibold">With a button on each side</h2>
    <IInputNumber look="stepper" value={1} min="0" max="5" aria-label="Guests" data-testid="guests" />
  </section>
</div>
