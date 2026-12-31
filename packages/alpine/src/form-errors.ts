import { focusTarget, requestReveal } from '@ispa-tech/element-core'
import { dotName } from './form-summary.ts'

export type FormErrors = Record<string, string | string[]>
export type FormErrorsOptions = {
  /** The `FormData` that was sent. A message about a field that has another value by now is not shown. */
  sent?: FormData
  /** The form, when the call does not come from inside it. */
  form?: HTMLFormElement | null
}
export type FormErrorsResult = {
  /** No form item has this name: tell it in another way, or nobody sees it. */
  unknown: Record<string, string[]>
  /** About a value that is gone. */
  stale: Record<string, string[]>
}

// The look of a message that the server draws (`form-item.blade.php`), and the edge of a field in error over any other tone. See classes.ts.
export const ERROR_MESSAGE = 'min-h-6 pt-1.5 text-xs/4 text-danger dark:text-danger-ink'
export const ERROR_EDGE = 'inset-ring-danger!'

/** How to take the messages of a form away, by form item. */
const shown = new WeakMap<HTMLFormElement, Map<HTMLElement, () => void>>()
let ids = 0

function clear(form: HTMLFormElement, item?: HTMLElement) {
  const all = shown.get(form)
  for (const [one, undo] of [...(all ?? [])]) {
    if (item && one !== item) continue
    all!.delete(one)
    undo()
  }
}

/** What the form posts for a field, to compare. A field `tags` is posted as `tags[]`, and a `period` as `period[from]`. */
const valueOf = (data: FormData, field: string) =>
  JSON.stringify([...data].filter(([name]) => dotName(name) === field || dotName(name).startsWith(`${field}.`)).map(([name, value]) => [name, typeof value === 'string' ? value : [value.name, value.size, value.lastModified]]))

/** Every control of the field is off, as in a form that is disabled while it sends: nobody can have changed it, and `FormData` leaves it out. */
const isOff = (item: HTMLElement) => {
  const controls = [...item.querySelectorAll('[name]')]
  return controls.length > 0 && controls.every((control) => control.matches(':disabled'))
}

function show(item: HTMLElement, messages: string[]): () => void {
  const body = item.querySelector<HTMLElement>('[data-part="control"]')!
  const input = body.querySelector<HTMLElement>('[data-part="control-input"]') ?? body
  // A help line, or the message of an earlier page, gives way.
  const help = [...body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.dataset.part === 'help' && !el.hidden)
  help.forEach((el) => (el.hidden = true))

  const line = document.createElement('div')
  line.className = ERROR_MESSAGE
  line.dataset.part = 'help'
  const text = document.createElement('div')
  text.id = `ispa-form-error-${++ids}`
  text.setAttribute('role', 'alert')
  text.textContent = messages.join(' ')
  line.append(text)
  input.after(line)

  // A group of boxes or radios is described as a whole.
  const boxes = input.querySelectorAll('input[type="radio"], input[type="checkbox"]')
  const group = boxes.length > 1 ? (input.querySelector<HTMLElement>('[role="radiogroup"], [role="group"], fieldset') ?? body) : null
  const control = group ?? focusTarget(input)
  const before = ['aria-invalid', 'aria-describedby'].map((name) => [name, control?.getAttribute(name) ?? null] as const)
  if (control) {
    if (!group || group.getAttribute('role') === 'radiogroup') control.setAttribute('aria-invalid', 'true')
    // What described it before stays, but for the message that was hidden.
    const hidden = help.flatMap((el) => [...el.querySelectorAll('[id]')].map(({ id }) => id))
    const others = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && !hidden.includes(id))
    control.setAttribute('aria-describedby', [...others, text.id].join(' '))
  }
  const box = control?.closest<HTMLElement>('[data-focus-ring]')
  if (box && item.contains(box)) box.classList.add(ERROR_EDGE)
  // The line takes the place of the margin, as in the markup of the server.
  const margin = item.style.marginBottom
  if (!help.length) item.style.marginBottom = '0'
  const status = item.dataset.status
  item.dataset.status = 'error'

  return () => {
    line.remove()
    help.forEach((el) => (el.hidden = false))
    for (const [name, value] of before) {
      if (value === null) control?.removeAttribute(name)
      else control?.setAttribute(name, value)
    }
    box?.classList.remove(ERROR_EDGE)
    item.style.marginBottom = margin
    if (status === undefined) delete item.dataset.status
    else item.dataset.status = status
  }
}

/**
 * `$ispaErrors(errors, { sent })`: puts the errors of a Laravel 422 answer (`{ 'rows.0.price': ['...'] }`) at the form items of those names, for a page
 * that sends its form with a script. It replaces what an earlier call showed, and moves the focus to the first field in error. A message goes when its
 * field changes, and all of them with a reset of the form or `$ispaErrors({})`. A form that posts and is drawn again by the server needs none of this.
 */
export function showFormErrors(form: HTMLFormElement | null | undefined, errors: FormErrors = {}, sent?: FormData): FormErrorsResult {
  const result: FormErrorsResult = { unknown: {}, stale: {} }
  const list = Object.entries(errors).map(([name, text]) => [dotName(name), ([] as string[]).concat(text)] as const)
  if (!form?.isConnected) return { ...result, stale: Object.fromEntries(list) }
  if (!shown.has(form)) {
    shown.set(form, new Map())
    const changed = (event: Event) => {
      for (const item of shown.get(form)!.keys()) if (item.contains(event.target as Node)) clear(form, item)
    }
    form.addEventListener('input', changed)
    form.addEventListener('change', changed)
    form.addEventListener('reset', (event) => setTimeout(() => event.defaultPrevented || clear(form)))
  }
  clear(form)

  const items = new Map<string, HTMLElement>()
  for (const el of form.querySelectorAll<HTMLElement>('[data-field]')) {
    if (el.closest('form') === form && el.querySelector('[data-part="control"]') && !items.has(el.dataset.field!)) items.set(el.dataset.field!, el)
  }
  const now = sent && new FormData(form)
  const at = new Map<HTMLElement, string[]>()
  for (const [name, messages] of list) {
    // `tags.0` is an entry of the field `tags`.
    let field = name
    while (!items.has(field) && /\.\d+$/.test(field)) field = field.replace(/\.\d+$/, '')
    const item = items.get(field)
    if (!item) result.unknown[name] = messages
    else if (now && !isOff(item) && valueOf(sent, field) !== valueOf(now, field)) result.stale[name] = messages
    else at.set(item, [...(at.get(item) ?? []), ...messages])
  }
  for (const [item, messages] of at) shown.get(form)!.set(item, show(item, messages))

  const first = [...items.values()].find((item) => at.has(item))
  const target = focusTarget(first?.querySelector('[data-part="control-input"]') ?? first?.querySelector('[data-part="control"]'))
  if (target) {
    requestReveal(target)
    target.focus()
  }
  return result
}

/** The magic: the form is the one around the element, or the one in it. */
export const formErrorsMagic = (el: HTMLElement) => (errors?: FormErrors, { sent, form }: FormErrorsOptions = {}) =>
  showFormErrors(form ?? el.closest('form') ?? el.querySelector('form'), errors, sent)
