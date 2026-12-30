import { onRestored } from '@ispa-tech/element-core'
import { getCurrentInstance, onBeforeUnmount, onMounted } from 'vue'

/**
 * A browser that opens a page again puts its own values into the native controls of the HTML that a server wrote, and tells nobody. The value is
 * the page's here (`v-model`), so the controls get it back: what is shown and sent is what the page has. `isChecked` says it for a box or a radio;
 * the text of a field is written by a new render. `control` is the one native control of a component that has no more.
 */
export function useRestored(isChecked?: (input: HTMLInputElement) => boolean, control?: () => HTMLInputElement | null): void {
  const self = getCurrentInstance()!
  let stop = () => {}
  onMounted(() => {
    const own = control?.() ?? self.subTree.el
    // A template with a comment beside its root starts with a text node.
    const root = own instanceof Element ? own : (own as Text).nextElementSibling!
    const put = () => {
      if (!isChecked) return self.proxy!.$forceUpdate()
      const inputs = root instanceof HTMLInputElement ? [root] : root.querySelectorAll<HTMLInputElement>('input[type="checkbox"], input[type="radio"]')
      for (const input of inputs) if (input.checked !== isChecked(input)) input.checked = isChecked(input)
    }
    if (isChecked) put()
    stop = onRestored(root, put)
  })
  onBeforeUnmount(() => stop())
}
