<script lang="ts">
  import { IActionBar } from '@ispa-tech/element-svelte'

  const files = ['Annual report.pdf', 'Brand guidelines.pdf', 'Price list.xlsx']
  let picked = $state(files.map(() => false))
  const count = $derived(picked.filter(Boolean).length)
</script>

{#snippet actions()}
  <button type="button" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary">Download</button>
  <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" onclick={() => (picked = files.map(() => false))}>Clear</button>
{/snippet}

<div class="grid gap-3 p-6 pb-28">
  <p class="text-sm/6 text-ink-muted">Pick one or more files and a bar with the next steps appears at the bottom.</p>
  <ul class="grid gap-2">
    {#each files as file, i (file)}
      <li>
        <label class="flex items-center gap-3 text-sm text-ink"><input class="size-4 rounded border-border-strong accent-primary" type="checkbox" bind:checked={picked[i]} />{file}</label>
      </li>
    {/each}
  </ul>
  <IActionBar data-testid="bar" open={count > 0} variant="bulk" {count} {actions} />
</div>
