import './styles.ts'
import '@ispa-tech/element-css/editable-text.css'
import { expose, READERS, saved } from './readers.ts'

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Card">
      <p><button type="submit">Save</button></p>
      <p><input name="title" aria-label="Title"></p>
      <p><textarea name="note" aria-label="Note"></textarea></p>
      <ispa-select class="ispa-select ispa-select--base" searchable><span class="ispa-select__field ispa-select__field--base"><select class="ispa-select__native" name="reader" aria-label="Reader"><option value=""></option>${READERS.map(
        (one) => `<option value="${one.value}">${one.label}</option>`,
      ).join('')}</select><span class="ispa-select__suffix"></span></span></ispa-select>
    </form>
    <ispa-editable-text class="ispa-editable-text"><input class="ispa-editable-text__input" value="Thư viện" aria-label="Shelf"></ispa-editable-text>
    <ispa-dialog>
      <dialog class="ispa-modal ispa-modal--top" aria-label="Dialog">
        <div class="ispa-modal__wrap"><div class="ispa-modal__layout ispa-modal__layout--top"><div class="ispa-modal__panel ispa-modal__panel--top" style="width: 520px">
          <div class="ispa-modal__body"><input aria-label="Inside"></div>
        </div></div></div>
      </dialog>
    </ispa-dialog>`
  target.addEventListener('ispa:save', (event) => void saved.push((event as CustomEvent<{ value: string }>).detail.value))
  expose({ show: () => target.querySelector('dialog')!.showModal() })
}
