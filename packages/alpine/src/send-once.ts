/**
 * What holds a form: the submit that sent it, or null for the work that `ispa-send-wait` handed over. `leaving`: the answer takes the place of
 * this page, and the browser has not asked the page yet whether it may go.
 */
type Hold = { submit: Event | null; leaving?: boolean }

let holds = new WeakMap<HTMLFormElement, Hold>()
let installed = false

const FORMS = 'form[data-send-once]'

/** How long a form that answers in another tab is held, because nothing tells when that has loaded: a double click is stopped, a later press is meant. */
const ELSEWHERE = 1000

const optedIn = (el: EventTarget | null) => (el instanceof HTMLFormElement && el.matches(FORMS) ? el : null)

/** The hold of a form. A submit that a listener prevented, also one that ran after ours, was never sent and holds nothing. */
const held = (form: HTMLFormElement) => {
  const hold = holds.get(form)
  return hold && !hold.submit?.defaultPrevented ? hold : undefined
}

/** Let the form be sent again. With `only`, just when that is still what holds it. */
function open(form: HTMLFormElement, only?: Hold) {
  if (only && holds.get(form) !== only) return
  holds.delete(form)
  form.removeAttribute('data-sending')
}

/** The attribute of the button (`formtarget`) wins over the one of the form. */
const setting = (form: HTMLFormElement, button: HTMLElement | null | undefined, name: string) => button?.getAttribute(`form${name}`) ?? form.getAttribute(name) ?? ''

/** Where the answer goes when this page stays: a frame of the page, or `true` for another tab. */
function elsewhere(form: HTMLFormElement, button: HTMLElement | null | undefined): HTMLIFrameElement | boolean {
  const target = setting(form, button, 'target') || (document.querySelector('base[target]')?.getAttribute('target') ?? '')
  if (['', '_self', '_parent', '_top'].includes(target.toLowerCase()) || target === window.name) return false
  return Array.from(document.querySelectorAll('iframe')).find((frame) => frame.name === target) ?? true
}

/**
 * `<x-ispa::form send-once>` writes `data-send-once`: the first submit goes to the server and the next ones are stopped until the page is
 * replaced. A second click, the Enter key and `requestSubmit()` all raise `submit`, which is stopped here before the page hears of it. No
 * button is disabled, so the button that was pressed keeps its name and value in the request. `form.submit()` raises no event and is not seen.
 *
 * The browser's own validation raises no `submit`, and a submit that any listener prevents does not hold the form. A page that sends the form
 * itself prevents the submit and hands the request over: `$dispatch('ispa-send-wait', promise)` holds the form until the promise settles.
 * `ispa-send-again` opens the form at once, and so does the answer when it loads in a frame of the page. A number in the attribute opens it after that many milliseconds. While it is held the form has
 * `data-sending`. One set of listeners serves the page.
 */
export function guardSendOnce(): void {
  if (installed || typeof document === 'undefined') return
  installed = true

  document.addEventListener(
    'submit',
    (event) => {
      const form = optedIn(event.target)
      // `method="dialog"` closes a dialog and sends nothing.
      if (!form || setting(form, event.submitter, 'method').toLowerCase() === 'dialog') return
      if (held(form)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
      // Held from now on, not from a later task: the second press of a double click can be waiting already.
      const other = elsewhere(form, event.submitter)
      const hold: Hold = { submit: event, leaving: other === false }
      holds.set(form, hold)
      setTimeout(() => held(form) === hold && form.setAttribute('data-sending', ''))
      if (other instanceof HTMLIFrameElement) other.addEventListener('load', () => open(form, hold), { once: true })
      const after = Number(form.getAttribute('data-send-once')) || (other === true ? ELSEWHERE : 0)
      if (after > 0) setTimeout(() => open(form, hold), after)
    },
    true,
  )

  document.addEventListener('ispa-send-wait', (event) => {
    const form = event.target instanceof Element ? optedIn(event.target.closest('form')) : null
    if (!form) return
    const hold: Hold = { submit: null }
    holds.set(form, hold)
    form.setAttribute('data-sending', '')
    const done = () => open(form, hold)
    // The page reports its own error.
    Promise.resolve((event as CustomEvent<unknown>).detail).then(done, done)
  })
  document.addEventListener('ispa-send-again', (event) => {
    const form = event.target instanceof Element ? optedIn(event.target.closest('form')) : null
    if (form) open(form)
  })

  // A page with unsaved changes asks whether to leave it. Who stays has sent nothing. The task runs when the question is answered; who leaves can
  // press again until the answer of the server is there, and is then asked again. Only the first question after a submit is about that submit.
  window.addEventListener('beforeunload', (event) => {
    for (const form of document.querySelectorAll<HTMLFormElement>(FORMS)) {
      const hold = held(form)
      if (!hold?.leaving) continue
      hold.leaving = false
      // A text in `returnValue` is the older way to ask. On an event that a script made it is a boolean and says something else.
      setTimeout(() => (event.defaultPrevented || (typeof event.returnValue === 'string' && event.returnValue !== '')) && open(form, hold))
    }
  })

  // Back to a page that the browser kept as it was: its request is over.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return
    holds = new WeakMap()
    document.querySelectorAll(`${FORMS}[data-sending]`).forEach((form) => form.removeAttribute('data-sending'))
  })
}
