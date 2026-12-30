import { confirm } from '@ispa-tech/element-vue'
import { onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'

/**
 * Guards the typed values of a dialog: asks before they are thrown away by a route change, a reload or the caller.
 * Back and Forward within the page (another filter or page of the list) close the dialog, so the list never changes
 * behind it. While `busy`, leaving is refused: a save that is on its way cannot be discarded.
 */
export function useUnsaved(options: { dirty: () => boolean; busy: () => boolean; close: () => void }) {
  const mayLeave = () =>
    !options.dirty() ||
    new Promise<boolean>((resolve) => {
      confirm({
        title: 'Discard your changes?',
        content: 'What you typed has not been saved.',
        okText: 'Discard',
        cancelText: 'Keep editing',
        okType: 'danger',
        onOk: () => resolve(true),
        onCancel: () => resolve(false),
      })
    })
  onBeforeRouteLeave(() => !options.busy() && mayLeave())
  onBeforeRouteUpdate(async () => {
    if (options.busy() || !(await mayLeave())) return false
    options.close()
  })
  const onUnload = (event: BeforeUnloadEvent) => void (options.dirty() && event.preventDefault())
  addEventListener('beforeunload', onUnload)
  onBeforeUnmount(() => removeEventListener('beforeunload', onUnload))
  return { mayLeave }
}
