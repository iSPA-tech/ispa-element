import { startPanel, type PanelConfig, type PanelController, type PanelState } from './popover.ts'

export type ConfirmDetail = {
  /** Keep OK busy until the promise settles. It closes when the promise fulfils, and a form is sent only then; when it rejects it stays open. */
  wait: (work: PromiseLike<unknown>) => void
  /** The submit button the popconfirm wraps, when it sits in a form. */
  submitter: HTMLButtonElement | HTMLInputElement | null
}

type ConfirmState = PanelState & { loading: boolean }

/**
 * `x-data="ispaPopconfirm({ placement, disabled, open, danger })"` on the root of a popconfirm: a child `[data-part="trigger"]`
 * with the trigger, and a child `[data-part="panel"]` (`role="dialog"`) with `[data-part="cancel"]` and
 * `[data-part="ok"]` buttons. Mirrors `i-popconfirm`: a click on the trigger opens it with the focus on OK (on Cancel with `danger`), Tab stays
 * between the two buttons, Escape, a press outside and Cancel close it and the focus goes back to the trigger.
 *
 * Events on the root (they do not bubble: `cancel` would otherwise reach the `cancel` listener of an enclosing
 * `<dialog>`): `confirm` (detail: `wait(promise)` and `submitter`; the event can be cancelled) and `cancel`; Escape
 * and a press outside answer nothing. `open-change` carries the state.
 *
 * When the trigger is a submit button in a form, its click asks first, and OK then submits the form with
 * `form.requestSubmit(trigger)`: the same submit as the click would have made, with the button's name and value. A
 * form is never submitted on Cancel or Escape, when a promise given to `wait` rejects, or when the panel was closed while it waited.
 */
export function ispaPopconfirm(config: PanelConfig & { danger?: boolean } = {}) {
  let ctl: PanelController | null = null
  const options: PanelConfig = { trigger: ['click'], placement: 'top', offset: 8, haspopup: 'dialog', ...config }
  const part = (name: 'ok' | 'cancel') => ctl?.panel.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null
  const first = () => part(config.danger ? 'cancel' : 'ok')

  return {
    open: config.open ?? false,
    loading: false,

    init(this: ConfirmState) {
      const self = this
      ctl = startPanel(this, options, {
        // The focus starts on OK, so Enter confirms; a destructive question (`danger`) starts on Cancel, so a second Enter does not delete.
        afterOpen: (_how, panel) => {
          first()?.focus()
          // OK is disabled: the panel takes the focus, so Tab still reaches it.
          if (!panel.contains(document.activeElement)) panel.focus()
        },
        onPanelKeydown: (event) => {
          if (event.key !== 'Tab') return
          // Two buttons: Tab from the last goes to the first and back, so the focus stays in the panel while it is open.
          const stops = [part('cancel'), part('ok')].filter((el): el is HTMLElement => !!el && !el.hasAttribute('disabled'))
          if (!stops.length) return
          const at = stops.indexOf(document.activeElement as HTMLElement)
          event.preventDefault()
          stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]!.focus()
        },
      })
      const current = ctl
      if (!current) return
      const trigger = current.trigger
      const submitter = (): ConfirmDetail['submitter'] =>
        (trigger instanceof HTMLButtonElement || trigger instanceof HTMLInputElement) && trigger.type === 'submit' && trigger.form ? trigger : null
      // The click asks first; a disabled popconfirm lets the click through to the button.
      trigger.addEventListener('click', (event) => {
        if (!options.disabled && submitter()) event.preventDefault()
      })

      const busy = (on: boolean) => {
        self.loading = on
        for (const name of ['ok', 'cancel'] as const) {
          const el = part(name)
          if (!el) continue
          if (on) {
            el.setAttribute('disabled', '')
            if (name === 'ok') el.setAttribute('aria-busy', 'true')
          } else {
            el.removeAttribute('disabled')
            el.removeAttribute('aria-busy')
          }
        }
      }
      // How often the panel has closed: an answer that comes late is not for a panel that was opened again.
      let closes = 0
      self.$watch('open', (open) => {
        if (open) return
        closes++
        // The next panel starts ready, also when the answer of this one is still to come.
        busy(false)
      })
      const okButton = part('ok')
      const ok = async () => {
        if (self.loading) return
        const pending: Array<PromiseLike<unknown>> = []
        const target = submitter()
        const event = new CustomEvent<ConfirmDetail>('confirm', { cancelable: true, detail: { wait: (work) => void pending.push(work), submitter: target } })
        self.$el.dispatchEvent(event)
        if (pending.length) {
          busy(true)
          const before = closes
          const results = await Promise.allSettled(pending)
          // Closed while it waited: the person has moved on, and so has the focus. A panel that was opened again keeps its own wait.
          if (closes !== before || !self.open) return
          busy(false)
          // The page reports its own error. The panel stays open, so a failure does not look like success: OK can be pressed again.
          if (results.some((result) => result.status === 'rejected')) return first()?.focus()
        }
        current.request(false, 'pointer', true)
        if (target?.form && !event.defaultPrevented) target.form.requestSubmit(target)
      }
      okButton?.addEventListener('click', ok)
      part('cancel')?.addEventListener('click', () => {
        if (self.loading) return
        self.$el.dispatchEvent(new CustomEvent('cancel'))
        current.request(false, 'pointer', true)
      })
    },

    destroy() {
      ctl?.destroy()
    },
  }
}
