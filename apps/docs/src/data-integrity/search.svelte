<script lang="ts">
  import { IForm, ISelect } from '@ispa-tech/element-svelte'
  import { modelIs, send } from './record.ts'
  import { searcher, type Option } from './searching.ts'

  let book = $state<string | null>(null)
  let options = $state<Option[]>([])
  let loading = $state(false)
  const search = searcher((found) => (options = found), (on) => (loading = on))
  modelIs(() => ({ book }))
</script>

<IForm aria-label="Lend" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send({ book }))}>
  <p><button type="submit">Save</button></p>
  <!-- There is no search event: the page listens to the field that the tag draws. -->
  <div aria-busy={loading} oninput={(event) => event.target instanceof HTMLInputElement && void search(event.target.value)}>
    <ISelect name="book" aria-label="Book" showSearch {options} bind:value={book} />
  </div>
</IForm>
