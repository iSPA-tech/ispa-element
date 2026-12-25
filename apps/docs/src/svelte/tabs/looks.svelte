<script lang="ts">
  import { ITabs } from '@ispa-tech/element-svelte'

  const items = [
    { key: 'overview', label: 'Overview', content: overview },
    { key: 'details', label: 'Details', content: details },
    { key: 'archive', label: 'Archive', content: archive, disabled: true },
  ]
  const looks = [
    { id: 'tabs-xs', title: 'Small', label: 'Small', size: 'xs' },
    { id: 'tabs-base', title: 'Base', label: 'Base', size: 'base' },
    { id: 'tabs-lg', title: 'Large', label: 'Large', size: 'lg' },
    { id: 'tabs-card', title: 'Card', label: 'Card', type: 'card' },
  ]
</script>

{#snippet body(text: string)}<div style="font-size: 14px; line-height: 20px; color: var(--color-ink)">{text}</div>{/snippet}
{#snippet overview()}{@render body('Overview body.')}{/snippet}
{#snippet details()}{@render body('Details body.')}{/snippet}
{#snippet archive()}{@render body('Archive body.')}{/snippet}

<div class="space-y-8 p-6">
  {#each looks as { id, title, ...look } (id)}
    <section class="space-y-2" aria-labelledby={id}>
      <h2 {id} class="text-sm font-semibold">{title}</h2>
      <ITabs {...look} {items} />
    </section>
  {/each}
</div>
