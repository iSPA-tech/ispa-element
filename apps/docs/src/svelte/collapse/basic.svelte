<script lang="ts">
  import { ICollapse } from '@ispa-tech/element-svelte'

  let several = $state(['a'])
  let one = $state(['x'])
  const shown = (keys: string[], open: string[]) => keys.filter((key) => open.includes(key)).join(',') || 'none'
</script>

{#snippet shipping()}<p class="text-sm">Ships in two days.</p>{/snippet}
{#snippet invoices()}<span class="text-xs text-ink-muted">3 invoices</span>{/snippet}
{#snippet billing()}<p class="text-sm">Invoices are monthly.</p>{/snippet}
{#snippet returns()}<p class="text-sm">Thirty days to return.</p>{/snippet}
{#snippet first()}<p class="text-sm">First body.</p>{/snippet}
{#snippet second()}<p class="text-sm">Second body.</p>{/snippet}

<div class="space-y-8 p-6">
  <section class="space-y-2" aria-labelledby="collapse-multi">
    <h2 id="collapse-multi" class="text-sm font-semibold">Several open</h2>
    <ICollapse
      data-list="open"
      bind:open={several}
      items={[{ key: 'a', header: 'Shipping', content: shipping }, { key: 'b', header: 'Billing', extra: invoices, content: billing }, { key: 'c', header: 'Returns', content: returns }]}
    />
    <p class="text-sm text-ink-muted" data-testid="open">Open: {shown(['a', 'b', 'c'], several)}</p>
  </section>

  <section class="space-y-2" aria-labelledby="collapse-accordion">
    <h2 id="collapse-accordion" class="text-sm font-semibold">Accordion, ghost</h2>
    <ICollapse data-list="one" ghost accordion="accordion" bind:open={one} items={[{ key: 'x', header: 'First', content: first }, { key: 'y', header: 'Second', content: second }]} />
    <p class="text-sm text-ink-muted" data-testid="one">Open: {shown(['x', 'y'], one)}</p>
  </section>
</div>
