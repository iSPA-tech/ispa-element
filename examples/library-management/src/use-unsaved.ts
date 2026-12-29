import { confirm } from '@ispa-tech/element-vue'
import { onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

/** Asks before typed values are thrown away: on a route change, on reload, and when the caller asks. While `busy`, leaving is refused. */
export function useUnsaved(dirty: () => boolean, busy: () => boolean = () => false) {
  const mayLeave = () =>
    !dirty() ||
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
  // A save that is on its way cannot be discarded, so there is nothing to ask.
  onBeforeRouteLeave(() => !busy() && mayLeave())
  const onUnload = (event: BeforeUnloadEvent) => void (dirty() && event.preventDefault())
  addEventListener('beforeunload', onUnload)
  onBeforeUnmount(() => removeEventListener('beforeunload', onUnload))
  return { mayLeave }
}
