import { watchExpressiveMotion, watchTimeline } from '@ispa-tech/element-core'
import { IspaElement } from './base.ts'

/**
 * `<ispa-timeline>` around an `<ol class="ispa-timeline">` whose items have a line that fills: the line fills and the items light up as the
 * page is read. Only with `data-motion="expressive"` on the page, and not for a person who asked for less motion: then every item is lit.
 */
export class IspaTimeline extends IspaElement {
  protected start(): () => void {
    const list = () => this.querySelector<HTMLElement>('.ispa-timeline')
    let stop: (() => void) | undefined
    const unwatch = watchExpressiveMotion(list, (on) => {
      stop?.()
      stop = on && list() ? watchTimeline(list()!) : undefined
    })
    return () => {
      unwatch()
      stop?.()
    }
  }
}
