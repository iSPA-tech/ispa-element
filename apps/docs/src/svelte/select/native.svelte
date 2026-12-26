<script lang="ts">
  import { IButton, IInput, ISelect } from '@ispa-tech/element-svelte'

  const statuses = [
    { value: 'draft', label: 'Draft' },
    { value: 'review', label: 'In review' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived', disabled: true },
  ]
  const sizes = ['xs', 'sm', 'base', 'md', 'lg']
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="native-select">
    <h2 id="native-select" class="text-sm font-semibold">The browser's own list</h2>
    <ISelect drawn={false} style="width: 224px" name="status" aria-label="Status" data-testid="status" options={statuses} value="review" />
  </section>

  <section class="space-y-2" aria-labelledby="native-states">
    <h2 id="native-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <ISelect drawn={false} style="width: 160px" disabled aria-label="Disabled" options={statuses} value="draft" />
      <ISelect drawn={false} style="width: 160px" status="error" aria-label="With an error" options={statuses} value="draft" />
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="native-sizes">
    <h2 id="native-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
    {#each sizes as size}
      <div class="flex items-center gap-2" data-row={size}>
        <ISelect drawn={false} size={size} style="width: 144px" aria-label={`Select ${size}`} options={statuses} value="draft" />
        <IInput size={size} class="w-28" value={size} aria-label={`Input ${size}`} />
        <IButton size={size}>Save</IButton>
      </div>
    {/each}
  </section>
</div>
