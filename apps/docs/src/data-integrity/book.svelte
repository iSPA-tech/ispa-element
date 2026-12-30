<script lang="ts">
  import { IButton, IDatePicker, IForm, IInputNumber, ISelect, ISlider, ISwitch } from '@ispa-tech/element-svelte'
  import { FIRST, readDay, SHELVES, writeDay } from './books.ts'
  import { modelIs, send } from './record.ts'

  const first = () => ({ ...FIRST, due: readDay(FIRST.due) })
  let book = $state(first())
  let saving = $state(false)
  const values = () => ({ ...book, due: writeDay(book.due) })
  modelIs(values)
  // A reset of the browser empties the fields of a Svelte form, as `bind:value` writes no default value: the page puts its own first values back.
  const reset = (event: Event) => (event.preventDefault(), (book = first()))
  async function save(event: SubmitEvent) {
    event.preventDefault()
    saving = true
    await send(values())
    saving = false
  }
</script>

<IForm aria-label="Book" onsubmit={save} onreset={reset}>
  <div><IButton type="submit" loading={saving}>Save</IButton> <button type="reset">Reset</button></div>
  <div><label>Title <input name="title" bind:value={book.title} /></label></div>
  <div><IInputNumber name="copies" aria-label="Copies" bind:value={book.copies} /></div>
  <div><ISwitch name="lent" aria-label="Lent" bind:checked={book.lent} /></div>
  <div><ISlider name="score" aria-label="Score" bind:value={book.score} /></div>
  <div><ISelect name="shelf" aria-label="Shelf" options={SHELVES} showSearch bind:value={book.shelf} /></div>
  <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" bind:value={book.due} />
</IForm>
