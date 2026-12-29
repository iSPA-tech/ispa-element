import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/popover.css'
import '@ispa-tech/element-css/tooltip.css'
import { expose } from './escape-order.ts'

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <button type="button" id="open-panel">Panel</button>
    <ispa-popover trigger="hover"><span>Beside</span><div id="panel" popover="manual" class="ispa-popover">Panel text</div></ispa-popover>
    <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base"><span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base"><input class="ispa-picker__input" type="time" aria-label="Hour"></span></ispa-picker>
    <p><ispa-tooltip text="A hint"><button type="button">Hint</button></ispa-tooltip></p>
    <ispa-dialog>
      <dialog id="dialog" class="ispa-modal ispa-modal--top" aria-labelledby="dialog-title">
        <div class="ispa-modal__wrap"><div class="ispa-modal__layout ispa-modal__layout--top"><div class="ispa-modal__panel ispa-modal__panel--top" style="width: 520px">
          <div class="ispa-modal__header"><h2 id="dialog-title" class="ispa-modal__title">Dialog</h2></div>
          <div class="ispa-modal__body"><input aria-label="Name"><ispa-tooltip text="Inside the dialog"><button type="button">Inner</button></ispa-tooltip></div>
        </div></div></div>
      </dialog>
    </ispa-dialog>`
  target.querySelector('#open-panel')!.addEventListener('click', () => target.querySelector<HTMLElement>('#panel')!.showPopover())
  const dialog = target.querySelector<HTMLDialogElement>('#dialog')!
  expose({ show: (open) => (open ? dialog.showModal() : dialog.close()) })
}
