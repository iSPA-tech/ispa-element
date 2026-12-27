import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/modal.css'
import { bindStacked } from './stacked-modal-native.ts'

const modal = (id: string, title: string, body: string) => `
  <ispa-dialog>
    <dialog id="${id}" class="ispa-modal ispa-modal--top" aria-labelledby="${id}-title">
      <div class="ispa-modal__wrap">
        <div class="ispa-modal__layout ispa-modal__layout--top">
          <div class="ispa-modal__panel ispa-modal__panel--top" style="width: 520px">
            <div class="ispa-modal__header"><h2 id="${id}-title" class="ispa-modal__title">${title}</h2></div>
            <div class="ispa-modal__body">${body}</div>
            <div class="ispa-modal__footer">
              <button type="button" class="ispa-button ispa-button--default ispa-button--base" commandfor="${id}" command="request-close">Cancel</button>
              <button type="button" class="ispa-button ispa-button--primary ispa-button--base" data-ok>OK</button>
            </div>
            <button type="button" class="ispa-modal__close" aria-label="Close" commandfor="${id}" command="request-close">x</button>
          </div>
        </div>
      </div>
    </dialog>
  </ispa-dialog>`

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <button type="button" commandfor="a" command="show-modal">Open A</button>
    <button type="button" id="count">Count</button>
    <p>Pressed: <span data-testid="presses">0</span></p>
    <p>OK of B: <output>0</output></p>
    <div id="dialogs">
      ${modal('a', 'Modal A', '<input aria-label="Name"> <button type="button" commandfor="b" command="show-modal">Open B</button>')}
      ${modal('b', 'Modal B', '<input aria-label="Reason">')}
    </div>`
  bindStacked()
}
