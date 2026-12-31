import { bemClasses, editableTextRecipe, editOutcome, isImeKey } from '@ispa-tech/element-core'
import { announce, ask, draw, escapeText, idOf, IspaElement, textOf } from './base.ts'

const PENCIL = 'M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z'
const TICK = 'M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z'
const CROSS = 'M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z'
const HEADS = ['p', 'div', 'strong', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']

/**
 * `<ispa-editable-text class="ispa-editable-text"><input class="ispa-editable-text__input" name="title" value="…" aria-label="Title">`: shows
 * the value as text with a pencil, and the input only while it is edited. Enter, the tick and leaving the field save; Escape and the cross
 * go back. The native input holds the value, and sends `input` and `change` when a text is saved, not while it is typed.
 * `required`, `maxlength`, `placeholder` and `readonly` of the input count. `as="h2"` is the element that shows the text.
 * Event: `ispa:save` with `{ value }`: the page can prevent it, or answer later with `event.detail.wait(promise)`; a text that the promise
 * gives is the reason why it was not saved, and the field stays open with it.
 */
export class IspaEditableText extends IspaElement {
  #redraw = () => {}

  /** Show the value again, after a script has set it. */
  override refresh(): void {
    this.#redraw()
  }

  protected start(): (() => void) | undefined {
    const input = this.querySelector<HTMLInputElement>('input')
    if (!input) return
    const text = (key: string, fallback: string) => textOf(this, `ispa.editable-text.${key}`, fallback)
    const tag = this.getAttribute('as') ?? 'span'
    const { parts } = bemClasses(editableTextRecipe, { strong: tag === 'strong' })
    const label = input.getAttribute('aria-label') ?? input.labels?.[0]?.textContent?.trim() ?? ''
    const icon = (path: string) => `<svg class="${parts.icon}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${path}"/></svg>`
    const button = (part: string, name: string, path: string) => draw<HTMLButtonElement>(`<button type="button" class="${parts[part]}" aria-label="${escapeText(name)}">${icon(path)}</button>`)

    const view = draw(`<div class="${parts.view}"></div>`)
    const shown = draw(`<${HEADS.includes(tag) ? tag : 'span'} class="${parts.text}"></${HEADS.includes(tag) ? tag : 'span'}>`)
    const pencil = button('edit', text('edit', 'Edit {label}').replace('{label}', label), PENCIL)
    const row = draw(`<div class="${parts.row}"></div>`)
    const save = button('save', text('save', 'Save'), TICK)
    const cancel = button('cancel', text('cancel', 'Cancel'), CROSS)
    const tick = save.innerHTML
    const error = draw(`<p class="${parts.error}" role="alert"></p>`)
    const saving = draw(`<span class="${parts.saving}" role="status">${escapeText(text('saving', 'Saving…'))}</span>`)
    const place = document.createComment('')

    let phase: 'display' | 'editing' | 'saving' = 'display'
    let value = input.value
    const locked = input.readOnly
    const say = (message: string) => {
      if (message) {
        error.textContent = message
        this.append(error)
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', idOf(error))
      } else {
        error.remove()
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
      }
    }
    const set = (next: typeof phase) => {
      phase = next
      this.dataset.state = phase
      view.hidden = phase !== 'display'
      row.hidden = phase === 'display'
      input.readOnly = locked || phase === 'saving'
      const busy = phase === 'saving'
      save.innerHTML = busy ? `<svg class="${parts.spinner}" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><path d="M17 10a7 7 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>` : tick
      for (const el of [save, cancel]) busy ? el.setAttribute('aria-disabled', 'true') : el.removeAttribute('aria-disabled')
      busy ? this.setAttribute('aria-busy', 'true') : this.removeAttribute('aria-busy')
      if (busy) this.append(saving)
      else saving.remove()
    }
    const drawText = () => {
      shown.textContent = value || input.placeholder
      shown.dataset.empty = String(!value)
    }
    /** A person who has moved on to something else is not pulled back. */
    const focusOn = (el: HTMLElement) => {
      const active = document.activeElement
      if (!active || active === document.body || this.contains(active)) el.focus()
    }
    const edit = () => {
      if (phase !== 'display' || locked || input.disabled) return
      say('')
      set('editing')
      input.focus()
      input.select()
    }
    const close = (focus: boolean) => {
      say('')
      const back = focus && (!document.activeElement || document.activeElement === document.body || this.contains(document.activeElement))
      set('display')
      if (back) pencil.focus()
    }
    const finish = (next: string, focus: boolean) => {
      value = input.value = next
      drawText()
      close(focus)
      announce(input)
    }
    const commit = (left = false) => {
      if (phase !== 'editing') return
      const outcome = editOutcome(input.value, value, input.required)
      if (outcome.kind === 'required') {
        say(text('required', 'This field cannot be empty'))
        if (!left) input.focus()
        return
      }
      if (outcome.kind === 'unchanged') {
        input.value = value
        return close(!left)
      }
      say('')
      const next = outcome.value
      const answer = ask(this, 'ispa:save', { value: next })
      if (answer === false) return
      if (!answer) return finish(next, !left)
      set('saving')
      const refuse = (message: string) => {
        set('editing')
        say(message)
        focusOn(input)
      }
      answer.then((message) => phase === 'saving' && (typeof message === 'string' && message ? refuse(message) : finish(next, true)), () => phase === 'saving' && refuse(text('failed', 'Could not save')))
    }
    const undo = () => {
      if (phase !== 'editing') return
      input.value = value
      close(true)
      this.dispatchEvent(new CustomEvent('ispa:cancel', { bubbles: true }))
    }

    const events = new AbortController()
    const on = <T extends Event>(el: Element, type: string, act: (event: T) => void, capture = false) => el.addEventListener(type, act as EventListener, { signal: events.signal, capture })
    pencil.addEventListener('click', edit)
    save.addEventListener('click', () => commit())
    cancel.addEventListener('click', undo)
    for (const el of [save, cancel]) el.addEventListener('mousedown', (event) => event.preventDefault())
    // What is typed is a draft: the page hears of it when it is saved.
    for (const type of ['input', 'change']) on(this, type, (event) => event.isTrusted && event.stopPropagation(), true)
    on<KeyboardEvent>(this, 'keydown', (event) => {
      if (isImeKey(event) || phase !== 'editing') return
      if (event.key === 'Enter' && event.target === input) commit()
      else if (event.key === 'Escape') {
        // Used up here only while there is an edit to undo.
        event.stopPropagation()
        undo()
      } else return
      event.preventDefault()
    })
    on<FocusEvent>(input, 'blur', (event) => {
      // The window lost the focus, not the field: the person went to copy a word.
      if (document.hasFocus() && !this.contains(event.relatedTarget as Node | null)) commit(true)
    })
    // The browser cannot point at a field that is not shown.
    on(input, 'invalid', edit)

    input.before(place)
    row.append(input, save, cancel)
    view.append(shown, ...(locked ? [] : [pencil]))
    place.after(view, row)
    this.#redraw = () => {
      value = input.value
      drawText()
    }
    drawText()
    set('display')
    return () => {
      events.abort()
      if (phase !== 'display') input.value = value
      say('')
      input.readOnly = locked
      place.replaceWith(input)
      for (const el of [view, row, saving]) el.remove()
      this.removeAttribute('data-state')
      this.removeAttribute('aria-busy')
      this.#redraw = () => {}
    }
  }
}
