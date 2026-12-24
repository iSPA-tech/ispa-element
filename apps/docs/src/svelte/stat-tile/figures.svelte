<script lang="ts">
  import { IButton, IStatTile } from '@ispa-tech/element-svelte'

  let views = $state(12480)
  let opened = $state(0)
</script>

{#snippet renews()}Renews on <strong class="font-medium text-ink-muted">1 March</strong>{/snippet}

<div class="space-y-4 p-6">
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <IStatTile label="Page views" value={views} delta={20} description="Compared with last week" />
    <IStatTile label="Revenue" value={192900000} format="currency" delta={-3.2} />
    <IStatTile label="Conversion rate" value={4.6} format="percent" delta={0} />
    <IStatTile label="Average response time (lower is better)" value={2.4} fractionDigits={1} suffix="s" delta={12} reverse />
    <IStatTile label="Email quota" value={940} suffix="/ 1,000" meter={94} tone="warning" badge="Top up soon" />
    <IStatTile label="Failed payments" value={7} tone="danger" valueTone="danger" badge="Needs review" />
    <IStatTile label="Published posts" value={318} tone="success" valueTone="success" badge="On track" />
    <IStatTile label="Plan" value="Business" description={renews} />
  </div>
  <div class="grid gap-3 sm:grid-cols-2">
    <IStatTile onclick={() => opened++} label="Opens a panel (button tile)" value={opened} description="Activate to count" />
    <IStatTile href="/?example=button/variants" label="Goes to the button examples (link tile)" value={3} description="Three examples" />
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <IButton variant="primary" size="sm" onclick={() => (views += 1310)}>Add a day of traffic</IButton>
    <IButton size="sm" onclick={() => (views = 12480)}>Reset</IButton>
  </div>
</div>
