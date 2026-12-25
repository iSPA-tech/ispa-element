<script lang="ts">
  import { IButton, IProgress } from '@ispa-tech/element-svelte'

  let upload = $state(35)
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-3" aria-labelledby="progress-line">
    <h2 id="progress-line" class="text-sm font-semibold">Line</h2>
    <IProgress aria-label="Upload" data-testid="upload" percent={upload} />
    <IProgress aria-label="Storage used" percent={72} size="small" />
    <IProgress aria-label="Import" percent={45} status="exception" />
    <IProgress aria-label="Quota" percent={60} strokeColor="warning" showInfo={false} />
    <div class="flex flex-wrap gap-2">
      <IButton size="sm" data-testid="more" onclick={() => (upload = Math.min(100, upload + 35))}>Upload more</IButton>
      <IButton size="sm" variant="ghost" onclick={() => (upload = 0)}>Start again</IButton>
    </div>
  </section>

  <section class="space-y-3" aria-labelledby="progress-circle">
    <h2 id="progress-circle" class="text-sm font-semibold">Circle</h2>
    <div class="flex flex-wrap items-center gap-6">
      <IProgress type="circle" aria-label="Upload, as a circle" percent={35} />
      <IProgress type="circle" aria-label="Backup" percent={100} size="small" />
      <IProgress type="circle" aria-label="Sync" percent={30} size="small" status="exception" />
    </div>
  </section>
</div>
