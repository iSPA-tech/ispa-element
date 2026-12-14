// jsdom has a <dialog> element but not showModal() or close(). Enough of them for the dialogs under test: `open` is
// the attribute, close() fires `close`. Import for the side effect.
const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal: () => void }
proto.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
proto.close = function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}
export {}
