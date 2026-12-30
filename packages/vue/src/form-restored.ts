import { onRestored } from '@ispa-tech/element-core'
import { getCurrentInstance, onBeforeUnmount, onMounted } from 'vue'

function whenRestored(control: (() => Element | null) | undefined, put: (changed: Element[]) => void, start: boolean): void {
  const self = getCurrentInstance()!
  let stop = () => {}
  onMounted(() => {
    const own = control?.() ?? self.subTree.el
    // A template with a comment beside its root starts with a text node.
    stop = onRestored(own instanceof Element ? own : (own as Text).nextElementSibling!, put, start)
  })
  onBeforeUnmount(() => stop())
}

/**
 * A browser that opens a page again puts its own values into the native controls of the HTML that a server wrote, and tells nobody. The value is
 * the page's here (`v-model`), so the controls get it back: what is shown and sent is what the page has. The text of a field is written by a new render.
 */
export function useRestored(): void {
  const self = getCurrentInstance()!
  whenRestored(undefined, () => self.proxy!.$forceUpdate(), false)
}

/**
 * The same for boxes and radios. `isChecked` says it for each of them, and nothing for one that is not of this component: a slot can hold any
 * control. `control` is the one native control of a component that has no more.
 */
export function useRestoredBoxes(isChecked: (input: HTMLInputElement) => boolean | undefined, control?: () => HTMLInputElement | null): void {
  whenRestored(
    control,
    (changed) => {
      for (const input of changed as HTMLInputElement[]) {
        const on = isChecked(input)
        if (on !== undefined && input.checked !== on) input.checked = on
      }
    },
    true,
  )
}

/** The same for a text field that may have only a `defaultValue`. The page does not hold that one, so `free` takes the text of the browser over. */
export function useRestoredText(props: { modelValue: unknown; defaultValue: unknown }, control: () => HTMLInputElement | HTMLTextAreaElement | null, free: (text: string) => void): void {
  const self = getCurrentInstance()!
  whenRestored(control, () => ((props.modelValue ?? null) === null && props.defaultValue !== null ? free(control()!.value) : self.proxy!.$forceUpdate()), false)
}
