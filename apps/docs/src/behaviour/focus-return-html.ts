import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import '@ispa-tech/element-css/popconfirm.css'
import '@ispa-tech/element-css/popover.css'
import { bindFocusReturn } from './focus-return-native.ts'

const modal = (id: string, title: string, body: string) => `
  <ispa-dialog>
    <dialog id="${id}" class="ispa-modal ispa-modal--top" aria-labelledby="${id}-title">
      <div class="ispa-modal__wrap"><div class="ispa-modal__layout ispa-modal__layout--top"><div class="ispa-modal__panel ispa-modal__panel--top" style="width: 520px">
        <div class="ispa-modal__header"><h2 id="${id}-title" class="ispa-modal__title">${title}</h2></div>
        <div class="ispa-modal__body">${body}</div>
        <div class="ispa-modal__footer"><button type="button" class="ispa-button ispa-button--primary ispa-button--base" data-ok>OK</button></div>
      </div></div></div>
    </dialog>
  </ispa-dialog>`

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <button type="button">Elsewhere</button>
    <ispa-popover>
      <button type="button" popovertarget="panel">Panel</button>
      <div id="panel" popover class="ispa-popover"><button type="button" id="close-and-open">Close and open</button> <button type="button" id="open-over">Open over it</button></div>
    </ispa-popover>
    <ispa-popconfirm question="Really?"><button type="button" id="question">Question</button></ispa-popconfirm>
    <section aria-label="Area"><div id="area"></div></section>
    ${modal('dialog', 'Dialog', '<input aria-label="Name">')}
    ${modal('save', 'Save', '<input aria-label="Reason">')}`
  bindFocusReturn()
}
