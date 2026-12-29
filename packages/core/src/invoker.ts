/**
 * The control that a person pressed last. A press with the mouse gives a button the focus in Chromium and Firefox, and not in WebKit (Safari on
 * macOS): there `document.activeElement` does not tell which control opened a dialog. The same holds in every browser for a click that a script
 * or an assistive technology sends without a press.
 */
const CONTROL = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]'
let pressed: Element | null = null
// The last thing the person used was a pointer, not the keyboard.
let pointer = false

if (typeof document !== 'undefined') {
  // With the module, not with the first dialog: a dialog that is drawn by the press itself comes too late to see it.
  document.addEventListener('pointerdown', () => void (pointer = true), true)
  document.addEventListener('keydown', (event) => void (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key) || (pointer = false)), true)
  document.addEventListener('click', (event) => void (pressed = event.target instanceof Element ? event.target.closest(CONTROL) : null), true)
  // The person, or the page, has gone on to something else. A dialog that takes the focus as it opens is not that.
  document.addEventListener(
    'focusin',
    ({ target }) => {
      if (!pressed || !(target instanceof Element) || target.contains(pressed)) return
      const dialog = target.closest('dialog')
      if (!dialog || dialog.contains(pressed)) pressed = null
    },
    true,
  )
}

/**
 * The control that opens `dialog` now: what has the focus, or the control that was pressed last when nothing has it, or only something around that
 * control. Asked for a dialog that is open already, what has the focus inside it does not count.
 */
export function invoker(dialog?: Element): Element | null {
  const at = document.activeElement
  const own = at && at !== document.body && !dialog?.contains(at) ? at : null
  if (!pressed || dialog?.contains(pressed) || (own && !own.contains(pressed))) return own
  if (own && own !== pressed) standIns.set(pressed, own)
  else standIns.delete(pressed)
  return pressed
}

/** What had the focus in place of the button that was pressed: something around it, such as the dialog it is in. The browser gives the focus back to that. */
export const standIns = new WeakMap<Element, Element>()

/** The press has opened its dialog, and has no say in the next one. */
export const usePress = (): void => void (pressed = null)

/**
 * Give `el` the focus back. After a press with a pointer a button shows no focus ring, as it would show none by itself; a field that is typed in always
 * does. A browser that does not know `focusVisible` decides by itself.
 */
export function refocus(el: HTMLElement, preventScroll: boolean): void {
  const quiet = pointer && !el.matches('input, textarea, select, [contenteditable]')
  el.focus({ preventScroll, ...(quiet && { focusVisible: false }) } as FocusOptions)
}
