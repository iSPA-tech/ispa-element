<script lang="ts">
  import { ITimeline, ITimelineItem } from '@ispa-tech/element-svelte'

  const events = [
    ['Order created', '2026-12-14 08:30', 'Placed from the storefront'],
    ['Payment received', '2026-12-14 08:41', 'Bank transfer, matched by reference'],
    ['Shipped', '2026-12-14 15:02', 'Handed to the courier'],
  ]
  const pill = 'me-2 inline-flex h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap ml-2'
  const steps = [
    { color: 'green', name: 'draft', tag: 'pass', look: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/20' },
    { color: 'red', name: 'review', tag: 'fail', look: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/20' },
    { color: 'gray', name: 'publish', tag: 'skip', look: 'bg-surface-sunken text-ink border-border' },
    { color: 'blue', name: 'archive', tag: 'other', look: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/20' },
  ]
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="tl-plain">
    <h2 id="tl-plain" class="text-sm font-semibold">Events, in order</h2>
    <ITimeline data-testid="plain">
      {#each events as [title, at, note] (title)}
        <ITimelineItem>
          <div class="font-medium">{title}</div>
          <div class="text-xs text-ink-muted">{at}</div>
          <div class="text-xs text-ink-faint">{note}</div>
        </ITimelineItem>
      {/each}
    </ITimeline>
  </section>

  <section class="space-y-2" aria-labelledby="tl-color">
    <h2 id="tl-color" class="text-sm font-semibold">Dots coloured by status</h2>
    <ITimeline data-testid="colored">
      {#each steps as { color, name, tag, look } (name)}
        <ITimelineItem {color}><span class="font-medium">{name}</span><span class={`${pill} ${look}`}>{tag}</span></ITimelineItem>
      {/each}
      <ITimelineItem color="rgb(124, 58, 237)">Custom colour</ITimelineItem>
    </ITimeline>
  </section>
</div>
