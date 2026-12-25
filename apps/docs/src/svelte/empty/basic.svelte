<script lang="ts">
  import { IButton, IEmpty } from '@ispa-tech/element-svelte'

  const card = 'bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0'
  const magnifier = 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z'
  // The empty state stands where the list will be: the first post takes its place.
  let written = $state(false)
</script>

{#snippet write()}<IButton variant="primary" size="sm" onclick={() => (written = true)}>Write a post</IButton>{/snippet}
{#snippet clear()}<IButton size="sm">Clear filters</IButton>{/snippet}

<div class="grid gap-6 p-6 lg:grid-cols-2">
  <div class={card}>
    <h2 class="text-sm font-semibold">Posts</h2>
    {#if written}
      <div>
        <ul class="divide-y divide-border text-sm"><li class="py-2">My first post</li></ul>
        <IButton variant="ghost" size="sm" onclick={() => (written = false)}>Delete all posts</IButton>
      </div>
    {:else}
      <IEmpty title="No posts yet" description="Posts you write appear here, newest first." action={write} />
    {/if}
  </div>
  <div class={card}>
    <h2 class="text-sm font-semibold">Search results</h2>
    <IEmpty icon={magnifier} title="No posts match these filters" description="Try a wider date range, or clear the filters to see every post." action={clear} />
  </div>
  <div class={card}>
    <h2 class="text-sm font-semibold">Default text</h2>
    <IEmpty />
  </div>
</div>
