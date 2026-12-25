<script lang="ts">
  import { IButton, IInput, IPopover } from '@ispa-tech/element-svelte'

  let filters = $state(false)
  let status = $derived(filters ? 'open' : 'closed')
</script>

{#snippet columns()}<p>Choose which columns the table shows.</p>{/snippet}
{#snippet options()}
  <p>Only posts that are published.</p>
  <IButton size="xs" popovertarget="filters" popovertargetaction="hide">Close</IButton>
{/snippet}

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="popover-basic">
    <h2 id="popover-basic" class="text-sm font-semibold">Hover, click and focus</h2>
    <div class="flex flex-wrap items-center gap-3 pt-16">
      <IPopover title="Columns" content={columns}>
        <IButton size="sm">Hover</IButton>
      </IPopover>
      <!-- `popovertarget` is all the button needs; the tag places the panel. -->
      <IPopover trigger="click" id="filters" title="Filters" content={options} contentClass="space-y-2" bind:open={filters}>
        <IButton size="sm" popovertarget="filters">Click</IButton>
      </IPopover>
      <IPopover trigger="focus" aria-label="Help" content="Shown while the field has the focus.">
        <IInput style="width: 192px" placeholder="Focus me" aria-label="Focus me" />
      </IPopover>
      <span class="text-sm text-ink-muted" data-testid="state">{status}</span>
    </div>
  </section>
</div>
