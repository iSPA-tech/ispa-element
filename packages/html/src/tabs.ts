import { bemClasses, moveIndicator, REVEAL_EVENT, rovingKeys, tabsRecipe, watchExpressiveMotion, type IndicatorBox } from '@ispa-tech/element-core'
import { draw, idOf, IspaElement } from './base.ts'

const inactive = (tab: Element) => tab.getAttribute('aria-disabled') === 'true' || (tab as HTMLButtonElement).disabled

/**
 * `<ispa-tabs class="ispa-tabs">` around a `[role="tablist"]` and its `[role="tabpanel"]` elements. The first tab belongs to the first panel
 * and so on; the names between them are filled in when the page left them out. The arrow keys move the focus, Enter and Space choose.
 * Event: `ispa:change` on the tag, with the `index`, the `tab` and the `panel` in `detail`. Method: `select(index)`.
 */
export class IspaTabs extends IspaElement {
  get list(): HTMLElement | null {
    return this.querySelector<HTMLElement>('[role="tablist"]')
  }
  get tabs(): HTMLElement[] {
    return Array.from(this.list?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
  }
  get panels(): HTMLElement[] {
    return Array.from(this.querySelectorAll<HTMLElement>(':scope > [role="tabpanel"]'))
  }

  #place = () => {}

  /** Choose a tab, as a press on it would. */
  select(index: number): void {
    const { tabs, panels } = this
    const tab = tabs[index]
    if (!tab || inactive(tab) || tab.getAttribute('aria-selected') === 'true') return
    this.#show(index)
    this.dispatchEvent(new CustomEvent('ispa:change', { bubbles: true, detail: { index, tab, panel: panels[index] } }))
  }

  #show(index: number): void {
    this.tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index))
      tab.tabIndex = i === index ? 0 : -1
    })
    this.panels.forEach((panel, i) => {
      panel.hidden = i !== index
    })
    this.#place()
  }

  protected start(): (() => void) | undefined {
    const { list, tabs, panels } = this
    if (!list || !tabs.length) return
    tabs.forEach((tab, i) => {
      const panel = panels[i]
      if (!panel) return
      if (!tab.hasAttribute('aria-controls')) tab.setAttribute('aria-controls', idOf(panel))
      if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', idOf(tab))
      if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0
    })
    const chosen = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')
    this.#show(chosen < 0 ? tabs.findIndex((tab) => !inactive(tab)) : chosen)

    const events = new AbortController()
    const { signal } = events
    list.addEventListener('click', (event) => this.select(this.tabs.findIndex((tab) => tab.contains(event.target as Node))), { signal })
    list.addEventListener('keydown', (event) => {
      const now = this.tabs
      const from = now.findIndex((tab) => tab === event.target)
      let next = from < 0 ? null : rovingKeys(event, from, now.length)
      if (next === null) return
      event.preventDefault()
      // Inactive tabs are skipped in the direction of travel; Home looks forward and End looks back.
      const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
      for (let tries = 0; tries < now.length && inactive(now[next]!); tries++) next = (next + step + now.length) % now.length
      now[next]!.focus()
    }, { signal })
    // A field with an error in a hidden panel asks to be shown.
    this.addEventListener(REVEAL_EVENT, (event) => {
      const index = this.panels.findIndex((panel) => panel.contains(event.target as Node))
      if (index >= 0) this.select(index)
    }, { signal })

    const unwatch = tabs[0]!.classList.contains('ispa-tabs__tab--line') ? watchExpressiveMotion(() => list, (on) => this.#slide(on)) : null
    return () => {
      events.abort()
      unwatch?.()
      this.#slide(false)
    }
  }

  /** The expressive layer: one line that slides to the chosen tab, instead of a line of each tab. */
  #slide(on: boolean): void {
    this.querySelector(':scope .ispa-tabs__indicator')?.remove()
    this.#place = () => {}
    for (const tab of this.tabs) tab.classList.toggle('ispa-tabs__tab--sliding', on)
    if (!on || !this.list) return
    const mark = draw(`<span class="${bemClasses(tabsRecipe).parts.indicator}" aria-hidden="true"></span>`)
    this.list.append(mark)
    let last: IndicatorBox | null = null
    this.#place = () => {
      const tab = this.tabs.find((el) => el.getAttribute('aria-selected') === 'true')
      if (!tab) return
      const next = { offset: tab.offsetLeft, size: tab.offsetWidth }
      moveIndicator(mark, last, next, { offset: '--x', size: '--w', scale: '--sx' })
      if (!last) requestAnimationFrame(() => mark.setAttribute('data-ready', ''))
      last = next
    }
    this.#place()
  }
}
