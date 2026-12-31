import { keepFocus, STATUS_ICONS, isImeKey, readsSame } from '@ispa-tech/element-core'
import type { DirectiveCallback } from 'alpinejs'
import { onEscape, openLayer, isTopmost } from './layers.ts'
import { bringHostsHome } from './message-host.ts'
import { uiString } from './strings.ts'

/** The options of `$ispaConfirm`. A string only: the text goes in as text, never as markup. */
export type ConfirmOptions = {
  title?: string
  content?: string
  okText?: string
  cancelText?: string
  /** The OK button is red, and the icon is the danger one. */
  danger?: boolean
  /** A text the person must type before OK is enabled (after trimming both ends), for an action that cannot be undone. */
  confirmText?: string
}

// Literal class names, as the Vue `i-confirm` and `i-button` carry them. A site's Tailwind build does not read this
// package's code: `classes.txt` (see classes.ts) lists them.
export const CONFIRM_CLASSES = {
  dialog:
    'i-confirm m-auto w-104 max-w-[calc(100vw-2rem)] rounded-xl bg-surface p-0 text-ink shadow-lg inset-ring inset-ring-border backdrop:bg-shade-strong open:animate-fade-in expressive:open:animate-pop-in expressive:open:[animation-duration:220ms] depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift',
  body: 'p-6',
  row: 'flex items-start gap-3',
  icon: 'mt-0.5 size-5 shrink-0',
  text: 'min-w-0 flex-1 wrap-break-word',
  title: 'm-0 text-base font-semibold',
  content: 'text-sm text-ink-muted',
  contentBelowTitle: 'mt-2',
  field: 'mt-4',
  label: 'block text-sm text-ink',
  input: 'mt-2 block w-full rounded-md border-0 bg-surface px-3 py-2 text-sm text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
  actions: 'mt-6 flex flex-wrap justify-end gap-2',
  button: 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all px-3 py-2 text-sm rounded-md disabled:cursor-not-allowed disabled:opacity-50 expressive:active:scale-[.97] expressive:hover:-translate-y-px',
  cancel: 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover',
  ok: 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent depth:shadow-soft depth:hover:shadow-lift',
  okDanger: 'bg-danger-soft text-danger-ink inset-ring-transparent hover:opacity-90',
  toneWarning: 'text-warning',
  toneDanger: 'text-danger',
}

let serial = 0
const SVG = 'http://www.w3.org/2000/svg'

/**
 * Ask the person to confirm, in a native modal `<dialog>` (role `alertdialog`): the focus starts on OK, or on
 * Cancel with `danger`, Enter presses the button with the focus, Escape cancels, Tab stays inside, and the focus goes back to what had it. Resolves `true` on OK and
 * `false` on Cancel or Escape. Also available in Alpine expressions as `$ispaConfirm`.
 * The default texts come from the page strings `confirm.ok` and `confirm.cancel` (see `uiString`). With `confirmText`
 * the dialog also asks for that text in a field (page string `confirm.type-to-confirm`), the focus starts in the field, and
 * OK stays disabled until the trimmed input equals it.
 */
export function confirmDialog(options: ConfirmOptions = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const id = `ispa-confirm-${++serial}`
    const part = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, name?: string) => {
      const el = document.createElement(tag)
      el.className = className
      if (name) el.dataset.part = name
      return el
    }

    const dialog = part('dialog', CONFIRM_CLASSES.dialog)
    dialog.setAttribute('role', 'alertdialog')
    const body = part('div', CONFIRM_CLASSES.body)
    const row = part('div', CONFIRM_CLASSES.row)
    const icon = document.createElementNS(SVG, 'svg')
    icon.setAttribute('class', `${CONFIRM_CLASSES.icon} ${options.danger ? CONFIRM_CLASSES.toneDanger : CONFIRM_CLASSES.toneWarning}`)
    icon.setAttribute('viewBox', '0 0 20 20')
    icon.setAttribute('fill', 'currentColor')
    icon.setAttribute('aria-hidden', 'true')
    icon.dataset.part = 'icon'
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('fill-rule', 'evenodd')
    path.setAttribute('clip-rule', 'evenodd')
    path.setAttribute('d', STATUS_ICONS[options.danger ? 'danger' : 'warning']!)
    icon.append(path)
    const text = part('div', CONFIRM_CLASSES.text)
    row.append(icon, text)
    if (options.title) {
      const title = part('h2', CONFIRM_CLASSES.title, 'title')
      title.id = `${id}-title`
      title.textContent = options.title
      text.append(title)
      dialog.setAttribute('aria-labelledby', title.id)
    }
    if (options.content) {
      const content = part('div', `${CONFIRM_CLASSES.content} ${options.title ? CONFIRM_CLASSES.contentBelowTitle : ''}`.trim(), 'content')
      content.id = `${id}-content`
      content.textContent = options.content
      text.append(content)
      dialog.setAttribute('aria-describedby', content.id)
    }
    // With a text to type, OK waits for it; the focus then starts in the field.
    const expected = String(options.confirmText ?? '').trim()
    let field: HTMLInputElement | null = null
    if (expected) {
      const wrap = part('div', CONFIRM_CLASSES.field, 'confirm-text')
      field = part('input', CONFIRM_CLASSES.input, 'field')
      field.id = `${id}-field`
      field.type = 'text'
      field.setAttribute('autocomplete', 'off')
      field.setAttribute('spellcheck', 'false')
      field.setAttribute('autocapitalize', 'off')
      const label = part('label', CONFIRM_CLASSES.label)
      label.htmlFor = field.id
      // The page string has a `{text}` place; the text to type is set in bold where it goes, as text and never as markup.
      const [before = '', after = ''] = uiString('confirm.type-to-confirm', 'Type {text} to confirm').split('{text}')
      const strong = document.createElement('strong')
      strong.className = 'font-semibold'
      strong.textContent = expected
      label.append(before, strong, after)
      wrap.append(label, field)
      text.append(wrap)
    }
    const actions = part('div', CONFIRM_CLASSES.actions, 'actions')
    const cancel = part('button', `${CONFIRM_CLASSES.button} ${CONFIRM_CLASSES.cancel}`, 'cancel')
    cancel.type = 'button'
    cancel.textContent = options.cancelText || uiString('confirm.cancel', 'Cancel')
    const ok = part('button', `${CONFIRM_CLASSES.button} ${options.danger ? CONFIRM_CLASSES.okDanger : CONFIRM_CLASSES.ok}`, 'ok')
    ok.type = 'button'
    ok.textContent = options.okText || uiString('confirm.ok', 'OK')
    if (field) ok.disabled = true
    actions.append(cancel, ok)
    body.append(row, actions)
    dialog.append(body)
    document.body.append(dialog)

    let settled = false
    const nothing = () => {}
    let release = nothing
    let stopEscape = nothing
    function settle(answer: boolean) {
      if (settled) return
      settled = true
      stopEscape()
      release()
      if (dialog.hasAttribute('open')) dialog.close()
      bringHostsHome(dialog)
      dialog.remove()
      giveBack()
      resolve(answer)
    }

    const matches = () => !field || readsSame(field.value.trim(), expected)
    field?.addEventListener('input', () => {
      ok.disabled = !matches()
    })
    // Enter in the field confirms only when the text matches; nothing happens before.
    field?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || isImeKey(event)) return
      event.preventDefault()
      if (matches()) settle(true)
    })
    ok.addEventListener('click', () => {
      if (matches()) settle(true)
    })
    cancel.addEventListener('click', () => settle(false))
    // The browser's own Escape (`cancel`) would close the dialog behind the page's back: it is prevented and handed
    // to the layer stack, which answers false for the topmost layer only.
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault()
      if (isTopmost(dialog)) settle(false)
    })
    // The browser closed it in spite of that: the answer is no.
    dialog.addEventListener('close', () => settle(false))
    const giveBack = keepFocus(dialog)
    dialog.showModal()
    release = openLayer(dialog)
    stopEscape = onEscape(dialog, () => settle(false))
    ;(field ?? (options.danger ? cancel : ok)).focus()
  })
}

// What is evaluated at once: a string, an object, and what `Js::from([...])` of Laravel writes.
const LITERAL = /^\s*(?:['"`]|\{[\s\S]*\}\s*$|JSON\.parse\()/
const PATH = /^[A-Za-z_$][\w$]*(\.[\w$]+)*$/

/**
 * `x-ispa-confirm="'Delete this post?'"` on a submit button or a link: the click asks first. Cancel stops the
 * click for good (nothing is submitted, no page opens); OK repeats the click, which then goes through. The expression
 * is a string, or an object with the options of `$ispaConfirm`: `{ title, content, okText, cancelText, danger, confirmText }`.
 * Text that is no expression (`x-ispa-confirm="Delete this post?"`) is used as the message as it is. `.danger` makes OK red.
 * Needs the `$ispaConfirm` dialog, which this directive shares.
 */
export const confirmDirective: DirectiveCallback = (el, { expression, modifiers }, { evaluate, cleanup }) => {
  const danger = modifiers.includes('danger')
  let confirmed = false
  let asking = false
  const question = (): ConfirmOptions => {
    const source = expression.trim()
    if (LITERAL.test(source) || PATH.test(source)) {
      // One word may be a name of the page's data or the message itself ("Delete"): `typeof` is safe for a name that does not exist.
      const known = LITERAL.test(source) || evaluate(`typeof ${source.split('.')[0]!}`) !== 'undefined'
      const value = known ? evaluate(source) : null
      if (typeof value === 'string') return { content: value, danger }
      if (typeof value === 'object' && value !== null) return { danger, ...value }
    }
    return { content: source, danger }
  }
  // Captured, so it runs before any other click handler of the element, which then runs only for the click that
  // was confirmed.
  const onClick = (event: Event) => {
    if (confirmed) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (asking) return
    asking = true
    void confirmDialog(question()).then((answer) => {
      asking = false
      if (!answer) return
      confirmed = true
      try {
        el.click()
      } finally {
        confirmed = false
      }
    })
  }
  el.addEventListener('click', onClick, true)
  cleanup(() => el.removeEventListener('click', onClick, true))
}
