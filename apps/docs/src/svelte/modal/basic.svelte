<script lang="ts">
  import { IButton, IInput, IModal } from '@ispa-tech/element-svelte'

  let tag = $state('Liturgy')
  let saved = $state('Nothing yet')
  let log = $state('Nothing yet')
  let rename = $state(false)
  let info = $state(false)

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 600))
    saved = `Saved ${tag}`
  }
</script>

<div class="space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="modal-basic">
    <h2 id="modal-basic" class="text-sm font-semibold">Rename with OK and Cancel</h2>
    <p class="text-sm text-ink-muted">OK keeps a spinner while the save runs. Escape, Cancel, the close button and the dark area all cancel.</p>
    <div class="flex flex-wrap items-center gap-3">
      <IButton onclick={() => (rename = true)}>Rename tag</IButton>
      <span class="text-sm text-ink-muted" data-testid="saved">Last result: {saved}</span>
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="modal-options">
    <h2 id="modal-options" class="text-sm font-semibold">Centered, no footer, mask that does not close</h2>
    <div class="flex flex-wrap gap-3">
      <IButton onclick={() => (info = true)}>Centered notice</IButton>
      <IButton commandfor="list" command="show-modal">Pinned dialog</IButton>
    </div>
  </section>

  <section class="space-y-2" aria-labelledby="modal-nested">
    <h2 id="modal-nested" class="text-sm font-semibold">A modal opened from a modal</h2>
    <IButton commandfor="outer" command="show-modal">Open first</IButton>
    <p class="text-sm text-ink-muted" data-testid="log">Last event: {log}</p>
  </section>
</div>

<IModal bind:open={rename} title="Rename the tag" okText="Save" onok={save} oncancel={() => (log = 'Rename cancelled')}>
  <label class="block text-sm" for="tag-name">Name</label>
  <IInput id="tag-name" bind:value={tag} />
</IModal>

<IModal bind:open={info} title="Maintenance tonight" width={420} centered footer={false}>
  <p>The site is read-only from 22:00 to 23:00.</p>
</IModal>

<IModal id="list" title="Pinned dialog" closedby="none" okText="Understood">
  <p>Only the Understood button closes this one.</p>
</IModal>

<IModal id="outer" title="First dialog" footer={false}>
  <p class="mb-3">The second dialog stacks on top; Escape closes it first.</p>
  <IButton commandfor="inner" command="show-modal">Open second</IButton>
  <IModal id="inner" title="Second dialog" okText="Done">
    <p>On top of the first.</p>
  </IModal>
</IModal>
