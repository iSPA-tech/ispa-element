<script lang="ts">
  import { IInputNumber, IModal } from '@ispa-tech/element-svelte'
  import { modelIs, send } from './record.ts'

  let record = $state({ id: 0, title: '', copies: 0 })
  let open = $state(false)
  modelIs(() => record)
  Object.assign(window, {
    edit: (id: number) => ((record = { id, title: `Book ${id}`, copies: id }), (open = true)),
    shut: () => (open = false),
  })
</script>

<!-- The dialog closes itself when the promise of OK fulfils. -->
<IModal bind:open title="Book" okText="Save" onok={() => send(record)}>
  <p><label>Title <input name="title" bind:value={record.title} /></label></p>
  <IInputNumber name="copies" aria-label="Copies" bind:value={record.copies} />
</IModal>
