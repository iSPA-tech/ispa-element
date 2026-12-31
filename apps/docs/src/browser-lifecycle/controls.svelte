<script lang="ts">
  import { ICheckbox, IDatePicker, IForm, IInput, IInputNumber, IRadioGroup, IRate, ISelect, ISlider, ISwitch, ITextarea } from '@ispa-tech/element-svelte'
  import { readDay, writeDay } from '../data-integrity/books.ts'
  import { modelIs } from '../data-integrity/record.ts'
  import { FIRST, GENRES, SENT, SHELVES } from './values.ts'

  const first = () => ({ ...FIRST, due: readDay(FIRST.due) })
  let book = $state(first())
  modelIs(() => ({ ...book, due: writeDay(book.due) }))
  // A reset of the browser empties the fields of a Svelte form, as `bind:value` writes no default value: the page puts its own first values back.
  const reset = (event: Event) => (event.preventDefault(), (book = first()))
</script>

<IForm action={SENT} method="post" aria-label="Book" onreset={reset}>
  <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
  <div><IInput name="title" aria-label="Title" showCount bind:value={book.title} /></div>
  <div><ITextarea name="notes" aria-label="Notes" showCount bind:value={book.notes} /></div>
  <div><IInput name="secret" aria-label="Secret" type="password" autocomplete="current-password" bind:value={book.secret} /></div>
  <div><IInputNumber name="copies" aria-label="Copies" max={50} autocomplete="on" bind:value={book.copies} /></div>
  <div><ICheckbox name="agree" bind:checked={book.agree}>Agree</ICheckbox></div>
  <IRadioGroup name="genre" aria-label="Genre" options={GENRES} bind:value={book.genre} />
  <div><ISwitch name="lent" aria-label="Lent" bind:checked={book.lent} /></div>
  <div><ISlider name="score" aria-label="Score" bind:value={book.score} /></div>
  <div><IRate name="rating" aria-label="Rating" bind:value={book.rating} /></div>
  <div><ISelect name="shelf" aria-label="Shelf" options={SHELVES} showSearch bind:value={book.shelf} /></div>
  <IDatePicker name="due" aria-label="Due" format="DD/MM/YYYY" bind:value={book.due} />
</IForm>
