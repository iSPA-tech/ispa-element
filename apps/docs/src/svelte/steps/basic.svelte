<script lang="ts">
  import { IButton, ISteps } from '@ispa-tech/element-svelte'

  const wide = ['Read the feedback', 'Check the data', 'Verify the sources', 'Write and apply', 'Close the feedback'].map((title) => ({ title }))
  const release = [
    { title: 'Draft', description: 'Write the text' },
    { title: 'Review', subTitle: '2 days', description: 'A second pair of eyes' },
    { title: 'Publish', description: 'Goes live' },
  ]
  let current = $state(1)
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="st-wide">
    <h2 id="st-wide" class="text-sm font-semibold">Across, when there is room</h2>
    <div class="w-[44rem] max-w-full" data-testid="wide">
      <ISteps aria-labelledby="st-wide" items={wide} {current} size="small" />
    </div>
    <div class="flex gap-2">
      <IButton size="sm" data-testid="back" onclick={() => (current = Math.max(0, current - 1))}>Back</IButton>
      <IButton size="sm" variant="primary" data-testid="next" onclick={() => (current = Math.min(wide.length, current + 1))}>Next</IButton>
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="st-detail">
    <h2 id="st-detail" class="text-sm font-semibold">With sub titles, descriptions and a failed step</h2>
    <div class="w-[44rem] max-w-full" data-testid="detail">
      <ISteps aria-labelledby="st-detail" style="width: 704px; max-width: 100%" items={release} current={1} status="error" />
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="st-narrow">
    <h2 id="st-narrow" class="text-sm font-semibold">Stacked, when the steps are narrow</h2>
    <div class="w-72" data-testid="narrow">
      <ISteps aria-labelledby="st-narrow" style="width: 288px; max-width: 100%" items={release} current={2} />
    </div>
  </section>
</div>
