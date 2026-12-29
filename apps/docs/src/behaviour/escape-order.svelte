<script lang="ts">
  import { IModal, IPopover, ITimePicker, ITooltip } from '@ispa-tech/element-svelte'
  import { expose } from './escape-order.ts'

  let dialog = $state(false)
  let panel = $state(false)
  expose({ show: (open) => (dialog = open) })
</script>

<!-- A panel that the page opens itself stays open under a dialog; one opened with `popovertarget` is closed by the browser. -->
<button type="button" onclick={() => (panel = true)}>Panel</button>
<IPopover bind:open={panel} content="Panel text"><span>Beside</span></IPopover>
<ITimePicker aria-label="Hour" />
<p><ITooltip title="A hint"><button type="button">Hint</button></ITooltip></p>
<IModal bind:open={dialog} title="Dialog">
  <input aria-label="Name" />
  <ITooltip title="Inside the dialog"><button type="button">Inner</button></ITooltip>
</IModal>
