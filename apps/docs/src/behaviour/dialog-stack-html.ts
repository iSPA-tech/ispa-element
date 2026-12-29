import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/popover.css'
import '@ispa-tech/element-css/select.css'
import '@ispa-tech/element-css/time-picker.css'
import { bindDialogStack } from './dialog-stack-native.ts'

const modal = (id: string, body: string) => `
  <ispa-dialog>
    <dialog id="${id}" class="ispa-modal ispa-modal--top" aria-labelledby="${id}-title">
      <div class="ispa-modal__wrap"><div class="ispa-modal__layout ispa-modal__layout--top"><div class="ispa-modal__panel ispa-modal__panel--top" style="width: 520px">
        <div class="ispa-modal__header"><h2 id="${id}-title" class="ispa-modal__title">Dialog ${id.toUpperCase()}</h2></div>
        <div class="ispa-modal__body">${body}</div>
      </div></div></div>
    </dialog>
  </ispa-dialog>`

const panels = `
  <ispa-popover><button type="button" popovertarget="panel">Panel</button><div id="panel" class="ispa-popover" popover role="dialog" aria-label="Panel"><button type="button">In the panel</button></div></ispa-popover>
  <ispa-select class="ispa-select ispa-select--base ispa-select--default" style="width: 160px"><span class="ispa-select__field ispa-select__field--base ispa-select__field--default"><select class="ispa-select__native ispa-select__native--base" aria-label="Colour"><option value=""></option><option value="red">Red</option><option value="blue">Blue</option></select></span></ispa-select>
  <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ispa-picker--default ispa-date-picker" style="width: 160px"><span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base ispa-picker__field--default"><input class="ispa-picker__input" type="date" aria-label="Day"></span></ispa-picker>
  <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ispa-picker--default ispa-time-picker" style="width: 160px"><span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base ispa-picker__field--default"><input class="ispa-picker__input" type="time" aria-label="Hour"></span></ispa-picker>`

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <section aria-label="Area"><button type="button" commandfor="a" command="show-modal">Open A</button></section>
    ${modal('a', '<input aria-label="Name"> <button type="button" commandfor="b" command="show-modal">Open B</button>')}
    ${modal('b', '<input aria-label="Name"> <button type="button" commandfor="c" command="show-modal">Open C</button>' + panels)}
    ${modal('c', '<input aria-label="Name">')}`
  bindDialogStack()
}
