import { startPanel, type PanelConfig, type PanelController, type PanelState } from './popover.ts'

/**
 * `x-data="ispaDropdown({ trigger, placement, disabled, open })"` on the root of a dropdown: a child
 * `[data-part="trigger"]` with the trigger, and a child `[data-part="panel"]` that holds a menu.
 * Mirrors `i-dropdown`: it opens on hover (after 0.15 s), click, right click, and on Enter, Space or ArrowDown on the
 * trigger (the first enabled item then takes the focus); a click opens it and leaves the focus on the trigger.
 * Escape closes it (only while it is the topmost layer) and the focus goes back to the trigger; a press outside, Tab
 * and a click on an enabled item close it. Dispatches `open-change`; bind the state with `x-modelable="open"`.
 */
export function ispaDropdown(config: PanelConfig = {}) {
  let ctl: PanelController | null = null
  const options: PanelConfig = {
    trigger: ['hover'],
    placement: 'bottomLeft',
    offset: 4,
    enterDelay: 0.15,
    leaveDelay: 0.1,
    haspopup: 'menu',
    matchWidth: true,
    closeOnTab: true,
    keyboardOpen: true,
    ...config,
  }
  return {
    open: config.open ?? false,
    init(this: PanelState) {
      ctl = startPanel(this, options, {
        // Opened with the keyboard: the first enabled item takes the focus. A mouse click leaves it on the trigger.
        afterOpen: (how, panel) => {
          if (how === 'keyboard') panel.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus()
        },
      })
      const panel = ctl?.panel
      if (!panel) return
      // A click on an enabled item closes it. The menu inside has already reported the choice (it is nearer to the click).
      panel.addEventListener('click', (event) => {
        const item = (event.target as Element).closest('[role="menuitem"]')
        if (item && item.getAttribute('aria-disabled') !== 'true') ctl?.request(false)
      })
    },
    destroy() {
      ctl?.destroy()
    },
  }
}
