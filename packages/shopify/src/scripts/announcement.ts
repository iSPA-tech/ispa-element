import { onDismiss } from '../../../html/src/clicks.ts'
import { once } from './start.ts'

once('dismiss', () => document.addEventListener('click', onDismiss))
// The block keeps which text was closed, so that a new one shows again.
once('announcement', () =>
  document.addEventListener('ispa:dismiss', (event) => {
    const box = (event.target as Element).closest<HTMLElement>('[data-announcement]')
    if (!box) return
    try {
      localStorage.setItem(box.id, box.dataset.announcement!)
    } catch {
      // A browser that keeps nothing shows the message again on the next page.
    }
  }),
)
