import '@ispa-tech/element-css/modal.css'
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

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <section aria-label="Area"><button type="button" commandfor="a" command="show-modal">Open A</button></section>
    ${modal('a', '<input aria-label="Name"> <button type="button" commandfor="b" command="show-modal">Open B</button>')}
    ${modal('b', '<input aria-label="Name"> <button type="button" commandfor="c" command="show-modal">Open C</button>')}
    ${modal('c', '<input aria-label="Name">')}`
  bindDialogStack()
}
