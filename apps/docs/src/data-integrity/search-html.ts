import './styles.ts'
import { searcher } from './searching.ts'

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Lend">
      <p><button type="submit">Save</button></p>
      <ispa-select class="ispa-select ispa-select--base" searchable><span class="ispa-select__field ispa-select__field--base">
        <select class="ispa-select__native" name="book" aria-label="Book"><option value=""></option></select><span class="ispa-select__suffix"></span></span></ispa-select>
    </form>`
  const tag = target.querySelector('ispa-select')!
  const select = target.querySelector('select')!
  // The chosen option stays in the list: the form reads the value from it.
  const search = searcher(
    (found) => {
      const chosen = [...select.selectedOptions]
      select.replaceChildren(new Option('', ''), ...found.filter((one) => one.value !== chosen[0]?.value).map((one) => new Option(one.label, one.value)), ...chosen.filter((one) => one.value))
      if (chosen[0]) select.value = chosen[0].value
    },
    (on) => tag.setAttribute('aria-busy', String(on)),
  )
  // There is no search event: the page listens to the field that the tag draws.
  tag.addEventListener('input', (event) => event.target instanceof HTMLInputElement && void search(event.target.value))
}
