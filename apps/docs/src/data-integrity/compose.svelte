<script lang="ts">
  import { IEditableText, IForm, IInput, IModal, ISelect, ITextarea } from '@ispa-tech/element-svelte'
  import { emptyCard, expose, READERS, saved } from './readers.ts'
  import { modelIs, send } from './record.ts'

  let card = $state(emptyCard())
  let renders = $state(0)
  let dialog = $state(false)
  modelIs(() => card)
  expose({ again: () => renders++, show: () => (dialog = true) })
</script>

<output>{renders}</output>
<IForm aria-label="Card" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send(card))}>
  <p><button type="submit">Save</button></p>
  <IInput name="title" aria-label="Title" showCount data-renders={renders} bind:value={card.title} />
  <ITextarea name="note" aria-label="Note" showCount data-renders={renders} bind:value={card.note} />
  <p><ISelect name="reader" aria-label="Reader" options={READERS} showSearch data-renders={renders} bind:value={card.reader} /></p>
</IForm>
<IEditableText value="Thư viện" label="Shelf" onsave={(value) => void saved.push(value)} />
<IModal bind:open={dialog} title="Dialog"><input aria-label="Inside" /></IModal>
