<script lang="ts">
  import { ITimeline, ITimelineItem } from '@ispa-tech/element-svelte'

  const steps = [
    ['Kick-off', 'We agree on the goal and the people involved.'],
    ['Design', 'Pages and flows are drawn and reviewed.'],
    ['Build', 'The site is built and filled with content.'],
    ['Launch', 'The site goes live and we watch it for a week.'],
  ]
</script>

<div class="p-6">
  <p class="max-w-prose text-sm text-ink-muted">With progress the line fills and each item lights up as it passes the middle of the screen. Scroll down to see it. Without the motion switch, with reduced motion, or without JavaScript every item is lit and the line is full.</p>
  <div class="h-[70vh]" aria-hidden="true"></div>
  <ITimeline progress aria-label="Project steps" data-testid="timeline">
    {#each steps as [title, text], i (title)}
      <ITimelineItem>
        <h3 class="font-semibold">{title}</h3>
        <p class={[i < steps.length - 1 && 'pb-24', 'text-ink-muted']}>{text}</p>
      </ITimelineItem>
    {/each}
  </ITimeline>
  <div class="h-[40vh]" aria-hidden="true"></div>
</div>
