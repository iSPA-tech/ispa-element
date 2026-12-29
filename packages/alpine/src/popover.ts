import { ownPanel } from '@ispa-tech/element-core'
import { placeFloating, type Placement } from './floating.ts'
import { onEscape, openLayer } from './layers.ts'
import type { Magics } from './types.ts'

/** What a floating panel needs to know; the Blade views write it as JSON into `x-data`. */
export type PanelConfig = {
  /** The panel is open from the start (the server rendered it shown). */
  open?: boolean
  /** What opens it: `hover`, `click`, `focus`, `contextmenu`. */
  trigger?: string[]
  placement?: Placement
  /** Distance from the trigger in px. */
  offset?: number
  /** Seconds the pointer rests on the trigger before the panel opens. */
  enterDelay?: number
  /** Seconds the pointer may be off both the trigger and the panel on its way from one to the other. */
  leaveDelay?: number
  /** Opening does nothing. */
  disabled?: boolean
  /** A tooltip: `aria-describedby` on the trigger, a disabled trigger gets a focusable wrapper, no text no panel. */
  describe?: boolean
  /** Value of `aria-haspopup` on the trigger (with `aria-expanded` and `aria-controls`); none for a tooltip. */
  haspopup?: string | null
  /** The panel is at least as wide as the trigger (menus). */
  matchWidth?: boolean
  /** Tab on the trigger or inside the panel closes it (menus). */
  closeOnTab?: boolean
  /** Enter, Space and ArrowDown on the trigger (menus). */
  keyboardOpen?: boolean
  /** The focus goes back to the trigger when the panel closes from inside or with Escape. Default true. */
  returnFocus?: boolean
}

type How = 'keyboard' | 'pointer'

export type PanelHooks = {
  /** Put the new state into the component (`open`); the component's watcher then calls `apply`. */
  write: (open: boolean) => void
  /** The panel is shown and placed. `how` says whether the keyboard opened it. */
  afterOpen?: (how: How, panel: HTMLElement, trigger: HTMLElement) => void
  /** A key pressed inside the panel. */
  onPanelKeydown?: (event: KeyboardEvent) => void
}

export type PanelController = {
  readonly trigger: HTMLElement
  readonly panel: HTMLElement
  readonly shown: boolean
  /** Ask for a state: the component's `open` changes, then `apply` does the work. */
  request: (next: boolean, how?: How, focusTrigger?: boolean) => void
  /** Do the work for a state (called by the component's watcher). `silent` skips the `open-change` event. */
  apply: (now: boolean, silent?: boolean) => void
  destroy: () => void
}

const EXPOSES = 'button, a[href], summary, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]'
// A loading button is `aria-disabled` too, but it still takes the pointer and the focus.
const isDisabled = (el: Element) => el.matches(':disabled, [aria-disabled="true"]:not([aria-busy="true"])')

/**
 * What the dropdown, the popover, the tooltip and the popconfirm share: the open state, the trigger events (hover with
 * delays, click, focus, right click, the menu keys), the press outside, Escape (only while it is the topmost layer),
 * the placement beside the trigger and the focus on the way out. The panel is shown by removing `hidden` and stays
 * where the server put it, inside the component: a panel inside a modal `<dialog>` is then drawn above the dialog's
 * backdrop, because its top layer holds the dialog's whole subtree.
 *
 * Markup: a root with a child `[data-part="trigger"]` (the trigger is its first element) and a child
 * `[data-part="panel"]` with an `id`.
 */
export function floatingPanel(root: HTMLElement, config: PanelConfig, hooks: PanelHooks): PanelController | null {
  const children = Array.from(root.children) as HTMLElement[]
  const foundWrap = children.find((el) => el.dataset.part === 'trigger')
  const foundPanel = children.find((el) => el.dataset.part === 'panel')
  if (!foundWrap || !foundPanel) return null
  // Closures below do not keep the narrowing of the guard; these constants have the narrowed type.
  const wrap: HTMLElement = foundWrap
  const panel: HTMLElement = foundPanel

  const names = config.trigger ?? ['hover']
  const has = (name: string) => names.includes(name)
  const placement = config.placement ?? 'bottom-start'
  const offset = config.offset ?? 8

  // A disabled control gets no pointer or focus events, so its focusable wrapper takes them (tooltip).
  let trigger = (wrap.firstElementChild as HTMLElement | null) ?? wrap
  if (config.describe && trigger !== wrap && isDisabled(trigger)) {
    trigger = wrap
    wrap.tabIndex = 0
  }
  const exposes = trigger.matches(EXPOSES)
  if (config.haspopup && exposes) {
    trigger.setAttribute('aria-haspopup', config.haspopup)
    trigger.setAttribute('aria-expanded', 'false')
    if (panel.id) trigger.setAttribute('aria-controls', panel.id)
  }
  if (config.describe && panel.id) trigger.setAttribute('aria-describedby', panel.id)

  let shown = false
  let want = false
  let how: How = 'pointer'
  let pendingFocus = false
  let enterTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined
  let point: HTMLElement | null = null
  let stopAnchor: (() => void) | null = null
  let releaseLayer: (() => void) | null = null
  let stopEscape: (() => void) | null = null
  const clearTimers = () => {
    clearTimeout(enterTimer)
    clearTimeout(leaveTimer)
  }
  const hasContent = () => !config.describe || panel.textContent!.trim() !== '' || panel.children.length > 0

  function request(next: boolean, by: How = 'pointer', focusTrigger = false) {
    clearTimers()
    if (next && (config.disabled || !hasContent())) return
    if (next === want) return
    want = next
    how = by
    pendingFocus = focusTrigger
    hooks.write(next)
  }

  const onOutside = (event: Event) => {
    const target = event.target as Node | null
    if (!target || panel.contains(target) || wrap.contains(target) || point?.contains(target)) return
    // A tooltip or hover popover is not closed by a press elsewhere (a page may hold it open with its model, and a press on the
    // button that does so must not undo it); one that opens by click or right click is.
    if (!has('click') && !has('contextmenu') && (has('hover') || has('focus'))) return
    request(false)
  }
  const onTab = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !config.closeOnTab) return
    const target = event.target as Node | null
    if (target && (panel.contains(target) || wrap.contains(target))) request(false)
  }

  function apply(now: boolean, silent = false) {
    if (now === shown) return
    const focusInside = panel.contains(document.activeElement)
    shown = now
    want = now
    if (config.haspopup && exposes) trigger.setAttribute('aria-expanded', String(now))
    if (now) {
      panel.hidden = false
      ownPanel(panel, trigger)
      releaseLayer = openLayer(panel)
      stopEscape = onEscape(panel, () => {
        // The focus goes back only when it was here: a panel opened by the pointer must not take it from another field.
        const active = document.activeElement
        request(false, 'pointer', !active || active === document.body || wrap.contains(active))
      })
      document.addEventListener('pointerdown', onOutside, true)
      document.addEventListener('keydown', onTab, true)
      if (config.matchWidth) panel.style.setProperty('min-width', `${trigger.getBoundingClientRect().width}px`, 'important')
      stopAnchor = placeFloating(point ?? trigger, panel, placement, offset)
      hooks.afterOpen?.(how, panel, trigger)
    } else {
      stopAnchor?.()
      stopAnchor = null
      releaseLayer?.()
      releaseLayer = null
      stopEscape?.()
      stopEscape = null
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('keydown', onTab, true)
      panel.hidden = true
      point?.remove()
      point = null
      if (config.returnFocus !== false && (pendingFocus || focusInside)) trigger.focus()
      pendingFocus = false
    }
    if (!silent) root.dispatchEvent(new CustomEvent('open-change', { bubbles: true, detail: now }))
  }

  const openSoon = () => {
    if (!has('hover') || config.disabled) return
    clearTimeout(leaveTimer)
    if (shown) return
    clearTimeout(enterTimer)
    enterTimer = setTimeout(() => request(true), (config.enterDelay ?? 0.1) * 1000)
  }
  const closeSoon = () => {
    if (!has('hover') && !has('focus')) return
    clearTimeout(enterTimer)
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(() => request(false), (config.leaveDelay ?? 0.1) * 1000)
  }
  const stay = () => clearTimeout(leaveTimer)
  // Tab moved the focus from the panel to something else (a press on plain text has no `relatedTarget`).
  const onPanelFocusout = (event: Event) => {
    const to = (event as FocusEvent).relatedTarget as Node | null
    if (has('focus') && to && !panel.contains(to)) closeSoon()
  }
  const onClick = () => {
    if (has('click') && !config.disabled) request(!want)
  }
  const onFocusin = () => {
    if (has('focus') && !config.disabled) {
      clearTimers()
      request(true)
    }
  }
  const onContextmenu = (event: Event) => {
    if (!has('contextmenu') || config.disabled) return
    event.preventDefault()
    const { clientX, clientY } = event as MouseEvent
    point?.remove()
    point = document.createElement('span')
    for (const [name, value] of Object.entries({ position: 'fixed', left: `${clientX}px`, top: `${clientY}px`, width: '0', height: '0' })) point.style.setProperty(name, value, 'important')
    root.appendChild(point)
    if (shown) {
      stopAnchor?.()
      stopAnchor = placeFloating(point, panel, placement, offset)
    } else request(true)
  }
  const focusFirst = () => panel.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus()
  const onTriggerKeydown = (event: Event) => {
    const e = event as KeyboardEvent
    if (!config.keyboardOpen || config.disabled || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'ArrowDown' && want) {
      e.preventDefault()
      focusFirst()
    } else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      request(!want, 'keyboard', true)
    }
  }
  // Space clicks on key up: stopping the key down alone does not stop that in every browser.
  const onTriggerKeyup = (event: Event) => {
    if (config.keyboardOpen && (event as KeyboardEvent).key === ' ') event.preventDefault()
  }
  const onPanelKeydown = (event: Event) => hooks.onPanelKeydown?.(event as KeyboardEvent)

  const triggerEvents: Array<[string, (e: Event) => void]> = [
    ['mouseenter', openSoon],
    ['mouseleave', closeSoon],
    ['click', onClick],
    ['focusin', onFocusin],
    ['focusout', closeSoon],
    ['contextmenu', onContextmenu],
    ['keydown', onTriggerKeydown],
    ['keyup', onTriggerKeyup],
  ]
  const panelEvents: Array<[string, (e: Event) => void]> = [
    ['mouseenter', stay],
    ['mouseleave', closeSoon],
    ['focusin', stay],
    ['focusout', onPanelFocusout],
    ['keydown', onPanelKeydown],
  ]
  for (const [name, handler] of triggerEvents) trigger.addEventListener(name, handler)
  for (const [name, handler] of panelEvents) panel.addEventListener(name, handler)

  return {
    trigger,
    panel,
    get shown() {
      return shown
    },
    request,
    apply,
    destroy() {
      clearTimers()
      apply(false, true)
      for (const [name, handler] of triggerEvents) trigger.removeEventListener(name, handler)
      for (const [name, handler] of panelEvents) panel.removeEventListener(name, handler)
    },
  }
}

/** The state every panel component keeps: `open`, bindable with `x-modelable="open"`. */
export type PanelState = Magics & { open: boolean }

/**
 * Start a panel on the component `self` and keep it in step with `self.open`. Returns the controller (null when the
 * markup has no trigger or panel).
 */
export function startPanel(self: PanelState, config: PanelConfig, hooks: Omit<PanelHooks, 'write'> = {}): PanelController | null {
  const ctl = floatingPanel(self.$el, config, { ...hooks, write: (open) => (self.open = open) })
  if (!ctl) return null
  if (self.open) ctl.apply(true, true)
  self.$watch('open', (value) => ctl.apply(Boolean(value)))
  return ctl
}

/**
 * `x-data="ispaPopover({ trigger, placement, ... })"` for a popover and, with `describe: true` and the hover and
 * focus triggers, a tooltip. Dispatches `open-change` (detail: the new state); bind the state with
 * `x-modelable="open"`.
 */
export function ispaPopover(config: PanelConfig = {}) {
  let ctl: PanelController | null = null
  const options: PanelConfig = { trigger: ['hover'], offset: 8, haspopup: config.describe ? null : 'dialog', ...config }
  return {
    open: config.open ?? false,
    init(this: PanelState) {
      ctl = startPanel(this, options)
    },
    destroy() {
      ctl?.destroy()
    },
  }
}
