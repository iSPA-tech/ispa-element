import { anchorTo, isUnderDialog, ownPanel, type Placement, isImeKey } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, ref, watch, type ComputedRef } from 'vue'
import { useTriggerElement } from './composables/trigger'

/**
 * Where a floating panel is placed in the document. A panel placed in `body` is hidden behind an open modal
 * `<dialog>` (the dialog sits in the top layer, above every z-index), so a trigger inside an open dialog gets
 * its panel inside that dialog.
 */
export function floatTarget(trigger: Element | null): HTMLElement {
  return (trigger?.closest('dialog[open]') as HTMLElement | null) ?? document.body
}

/** `trigger` as a list of names: one name, an array of names, or nothing. */
export function triggerNames(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : typeof value === 'string' && value ? [value] : []
}

/**
 * Only an element with a role that supports them may carry `aria-haspopup` and `aria-expanded`: a wrapper such as
 * the root of an input would fail an accessibility check.
 */
const EXPOSES = 'button, a[href], summary, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]'
const canExpose = (el: Element | null): el is Element => !!el && el.matches(EXPOSES)

type FloatOptions = {
  /** The page's props: the open state, the side and whether the panel may open at all. */
  props: { modelValue?: boolean; placement: Placement; disabled?: boolean }
  triggers: () => string[]
  enterDelay: number
  leaveDelay: number
  offset: number
  /** The value of `aria-haspopup` on the trigger. */
  haspopup: string
  /** Make the panel at least as wide as the trigger. */
  matchWidth?: boolean
  /** Tab inside the panel or on the trigger closes the panel (menus). */
  closeOnTab?: boolean
  /** Enter, Space and ArrowDown on the trigger (menus). */
  keyboardOpen?: boolean
  emit: (open: boolean) => void
  /** Tell the panel the height that is left beside the trigger, as `--ispa-available-height`. */
  fitHeight?: boolean
  /** The panel is placed. `how` says what opened it: the keyboard, a click on the trigger, or anything else. */
  afterOpen?: (how: 'keyboard' | 'click' | 'pointer', panel: HTMLElement) => void
}

/**
 * What a dropdown and a popover share: the open state (controlled by `modelValue` or kept inside), the trigger
 * events (hover with delays, click, focus, right click), the outside click and Escape, the placement beside the
 * trigger and the focus on the way out.
 */
export function useFloatingPanel(options: FloatOptions) {
  const { props } = options
  const inner = ref(false)
  const shown: ComputedRef<boolean> = computed(() => (props.modelValue ?? inner.value) && props.disabled !== true)
  let how: 'keyboard' | 'click' | 'pointer' = 'pointer'
  let enterTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined
  const clearTimers = () => {
    clearTimeout(enterTimer)
    clearTimeout(leaveTimer)
  }
  // The panel, the placement and the point of a right click live in plain variables: none needs a render.
  let panel: HTMLElement | null = null
  let stopAnchor: (() => void) | null = null
  let point: HTMLElement | null = null
  let returnFocus = false
  const setPanel = (el: unknown) => {
    panel = el as HTMLElement | null
  }

  function set(next: boolean, by: 'keyboard' | 'click' | 'pointer' = 'pointer', focusTrigger = false) {
    clearTimers()
    if (next === shown.value) return
    if (!next) returnFocus = focusTrigger || (!!panel && panel.contains(document.activeElement))
    how = by
    inner.value = next
    options.emit(next)
  }
  const has = (name: string) => options.triggers().includes(name)

  const openSoon = () => {
    if (!has('hover') || props.disabled) return
    clearTimeout(leaveTimer)
    if (shown.value) return
    clearTimeout(enterTimer)
    enterTimer = setTimeout(() => set(true), options.enterDelay * 1000)
  }
  const closeSoon = () => {
    if (!has('hover') && !has('focus')) return
    clearTimeout(enterTimer)
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(() => set(false), options.leaveDelay * 1000)
  }
  const stay = () => clearTimeout(leaveTimer)
  // Tab moved the focus from the panel to something else (a press on plain text has no `relatedTarget`).
  const onPanelFocusout = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null
    if (has('focus') && to && !panel?.contains(to)) closeSoon()
  }
  const onClick = () => {
    if (!has('click') || props.disabled) return
    set(!shown.value, 'click')
  }
  const onFocusin = () => {
    if (has('focus') && !props.disabled) {
      clearTimers()
      set(true)
    }
  }
  const onContextmenu = (event: Event) => {
    if (!has('contextmenu') || props.disabled) return
    event.preventDefault()
    const { clientX, clientY } = event as MouseEvent
    point?.remove()
    point = document.createElement('span')
    for (const [name, value] of Object.entries({ position: 'fixed', left: `${clientX}px`, top: `${clientY}px`, width: '0', height: '0' })) point.style.setProperty(name, value, 'important')
    document.body.appendChild(point)
    // Placing it again when it is already open: close first so the panel is placed at the new point.
    if (shown.value) {
      inner.value = false
      void nextTick(() => set(true))
    } else set(true)
  }

  const focusFirst = () => panel?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus()
  const onTriggerKeydown = (event: Event) => {
    const e = event as KeyboardEvent
    if (!options.keyboardOpen || props.disabled || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'ArrowDown' && shown.value) {
      e.preventDefault()
      focusFirst()
    } else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      set(!shown.value, 'keyboard', true)
    }
  }
  // Space clicks on key up: the key down alone does not stop that in every browser.
  const onTriggerKeyup = (event: Event) => {
    if (options.keyboardOpen && (event as KeyboardEvent).key === ' ') event.preventDefault()
  }

  const EVENTS: Array<[string, (e: Event) => void]> = [
    ['mouseenter', openSoon],
    ['mouseleave', closeSoon],
    ['click', onClick],
    ['focusin', onFocusin],
    ['focusout', closeSoon],
    ['contextmenu', onContextmenu],
    ['keydown', onTriggerKeydown],
    ['keyup', onTriggerKeyup],
  ]
  const { trigger, TriggerSlot } = useTriggerElement((el, previous) => {
    for (const [name, handler] of EVENTS) {
      previous?.removeEventListener(name, handler)
      el?.addEventListener(name, handler)
    }
    previous?.removeAttribute('aria-haspopup')
    previous?.removeAttribute('aria-expanded')
    if (canExpose(el)) {
      el.setAttribute('aria-haspopup', options.haspopup)
      el.setAttribute('aria-expanded', String(shown.value))
    }
  })

  // A press outside the panel and the trigger closes it. It is not an answer: nothing is returned.
  const onOutside = (event: Event) => {
    const target = event.target as Node | null
    if (!target || panel?.contains(target) || trigger()?.contains(target) || point?.contains(target)) return
    set(false)
  }
  const onKey = (event: KeyboardEvent) => {
    if (isImeKey(event)) return
    if (event.key === 'Escape') {
      // A dialog over the panel is the layer on top: the key is for it.
      if (panel && isUnderDialog(panel, event)) return
      event.preventDefault()
      event.stopPropagation()
      // The focus goes back only when it was here: a panel opened by the pointer must not take it from another field.
      const active = document.activeElement
      set(false, 'pointer', !active || active === document.body || !!trigger()?.contains(active))
      return
    }
    if (event.key === 'Tab' && options.closeOnTab) {
      const active = document.activeElement
      if (active && (panel?.contains(active) || trigger()?.contains(active))) set(false)
    }
  }

  watch(
    shown,
    async (now, before) => {
      const el = trigger()
      if (canExpose(el)) el.setAttribute('aria-expanded', String(now))
      stopAnchor?.()
      stopAnchor = null
      if (now) {
        document.addEventListener('pointerdown', onOutside, true)
        document.addEventListener('keydown', onKey, true)
        await nextTick()
        const anchor = point ?? el
        if (anchor && panel) {
          ownPanel(panel, el)
          if (options.matchWidth && el) panel.style.setProperty('min-width', `${el.getBoundingClientRect().width}px`, 'important')
          stopAnchor = anchorTo(anchor, panel, { placement: props.placement, offset: options.offset, fitHeight: options.fitHeight })
          options.afterOpen?.(how, panel)
          // A later open by `modelValue` is nobody's click.
          how = 'pointer'
        }
      } else {
        document.removeEventListener('pointerdown', onOutside, true)
        document.removeEventListener('keydown', onKey, true)
        point?.remove()
        point = null
        // Back to the trigger when the focus was in the panel (it is gone now) or Escape was pressed.
        if (before && returnFocus) el?.focus()
        returnFocus = false
      }
    },
    { flush: 'post' },
  )
  watch(() => props.placement, () => {
    if (!shown.value) return
    stopAnchor?.()
    const anchor = point ?? trigger()
    if (anchor && panel) stopAnchor = anchorTo(anchor, panel, { placement: props.placement, offset: options.offset, fitHeight: options.fitHeight })
  })

  onBeforeUnmount(() => {
    clearTimers()
    stopAnchor?.()
    stopAnchor = null
    point?.remove()
    document.removeEventListener('pointerdown', onOutside, true)
    document.removeEventListener('keydown', onKey, true)
    panel = null
  })

  return { shown, set, trigger, TriggerSlot, setPanel, stay, onPanelFocusout, closeSoon: () => closeSoon(), floatTarget: () => floatTarget(trigger()), focusFirst }
}
