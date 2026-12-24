<script lang="ts">
  import { IBadge, IButton, ITooltip } from '@ispa-tech/element-svelte'

  let pinned = $state<boolean>()
</script>

{#snippet seats()}Markup works too: <strong>3 of 10</strong> seats used{/snippet}

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="tooltip-basic">
    <h2 id="tooltip-basic" class="text-sm font-semibold">Hover or focus</h2>
    <p class="text-sm text-ink-muted">The tooltip adds no element around its trigger. It opens on hover after a short delay and at once on keyboard focus.</p>
    <div class="flex flex-wrap items-center gap-3 pt-8">
      <ITooltip title="Copy the link to this post"><IButton size="sm">Copy link</IButton></ITooltip>
      <ITooltip title="Opens below when there is room" placement="bottom"><IButton size="sm">Below</IButton></ITooltip>
      <ITooltip placement="right" title={seats}>
        <IButton variant="ghost" size="sm">With markup</IButton>
      </ITooltip>
      <ITooltip title="Shown on a link as well"><a class="text-sm text-primary-ink underline" href="/?example=button/variants">A link</a></ITooltip>
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="tooltip-disabled">
    <h2 id="tooltip-disabled" class="text-sm font-semibold">Disabled trigger</h2>
    <p class="text-sm text-ink-muted">A disabled button gets no events, so the tooltip gives it a focusable wrapper: the reason can be read by pointer and by keyboard.</p>
    <div class="pt-8">
      <ITooltip title="Only the site owner can delete the site" data-part="trigger"><IButton variant="danger" size="sm" disabled>Delete the site</IButton></ITooltip>
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="tooltip-open">
    <h2 id="tooltip-open" class="text-sm font-semibold">Controlled</h2>
    <div class="flex flex-wrap items-center gap-3 pt-8">
      <ITooltip title="Pinned from outside" open={pinned}><IBadge variant="info" size="md">Status</IBadge></ITooltip>
      <IButton size="sm" data-testid="pin" onclick={() => (pinned = !pinned)}>{pinned ? 'Hide' : 'Show'} the tooltip</IButton>
    </div>
  </section>
</div>
