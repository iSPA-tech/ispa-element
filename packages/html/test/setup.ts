// jsdom has neither open dialogs nor popovers: the parts of them that the elements use, as the specification describes them.
export {}

const fire = (el: Element, type: string, states?: [string, string]) => {
  const event = Object.assign(new Event(type, { cancelable: type === 'cancel' }), states && { oldState: states[0], newState: states[1] })
  return el.dispatchEvent(event)
}

Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  },
  close(this: HTMLDialogElement, value?: string) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    if (value !== undefined) this.returnValue = value
    fire(this, 'close')
  },
  requestClose: undefined,
})

const shown = new WeakSet<Element>()
const matches = Element.prototype.matches
Element.prototype.matches = function (selector: string) {
  return selector === ':popover-open' ? shown.has(this) : matches.call(this, selector)
}
Object.defineProperty(HTMLElement.prototype, 'popover', {
  configurable: true,
  get(this: HTMLElement) {
    const value = this.getAttribute('popover')
    return value === null ? null : value === 'manual' ? 'manual' : 'auto'
  },
  set(this: HTMLElement, value: string) {
    this.setAttribute('popover', value)
  },
})
Object.assign(HTMLElement.prototype, {
  showPopover(this: HTMLElement) {
    if (shown.has(this)) return
    fire(this, 'beforetoggle', ['closed', 'open'])
    shown.add(this)
    fire(this, 'toggle', ['closed', 'open'])
  },
  hidePopover(this: HTMLElement) {
    if (!shown.has(this)) return
    fire(this, 'beforetoggle', ['open', 'closed'])
    shown.delete(this)
    fire(this, 'toggle', ['open', 'closed'])
  },
  togglePopover(this: HTMLElement, force?: boolean) {
    if (force ?? !shown.has(this)) this.showPopover()
    else this.hidePopover()
    return shown.has(this)
  },
})
