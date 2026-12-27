<script lang="ts">
  import { IModal, IPopconfirm, IPopover, ISpin } from '@ispa-tech/element-svelte'
  import { expose, how } from './focus-return.ts'

  const kind = how()
  let dialog = $state(false)
  let save = $state(false)
  let loading = $state(false)
  let panel = $state(false)
  expose({ load: (on) => (loading = on) })
</script>

<button type="button">Elsewhere</button>
<IPopover id="panel" trigger="click" bind:open={panel}>
  <button type="button" popovertarget="panel">Panel</button>
  {#snippet content()}
    <button type="button" onclick={() => ((panel = false), (dialog = true))}>Close and open</button>
    <button type="button" onclick={() => (dialog = true)}>Open over it</button>
  {/snippet}
</IPopover>
<IPopconfirm title="Really?"><button type="button" onclick={() => (dialog = true)}>Question</button></IPopconfirm>
<section aria-label="Area">
  <ISpin spinning={kind === 'spin' && loading}>
    {#if !(kind === 'removed' && loading)}
      <button type="button" disabled={kind === 'disabled' && loading} onclick={() => (save = true)}>Inside</button>
    {/if}
  </ISpin>
</section>
<IModal bind:open={dialog} title="Dialog"><input aria-label="Name" /></IModal>
<IModal bind:open={save} title="Save" onok={() => void (loading = true)}><input aria-label="Reason" /></IModal>
