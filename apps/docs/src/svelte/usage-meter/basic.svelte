<script lang="ts">
  import { IUsageMeter } from '@ispa-tech/element-svelte'

  const storage = (photos: number, documents: number, backups?: number) => [
    { label: 'Photos', value: photos },
    { label: 'Documents', value: documents, color: backups === undefined ? undefined : 'info' },
    ...(backups === undefined ? [] : [{ label: 'Backups', value: backups, color: 'neutral' }]),
  ]
</script>

<div class="grid max-w-xl gap-8 p-6">
  <IUsageMeter data-testid="normal" label="Storage" unit="GB" max={50} segments={storage(18, 9, 6)} />
  <IUsageMeter data-testid="warning" label="Storage" unit="GB" max={50} segments={storage(31, 9)} />
  <IUsageMeter data-testid="danger" label="Storage" unit="GB" max={50} segments={storage(38, 15)} />
  <IUsageMeter data-testid="emails" label="Emails this month" max={20000} warnAt={0.6} segments={[{ label: 'Sent', value: 12480 }]} />
</div>
