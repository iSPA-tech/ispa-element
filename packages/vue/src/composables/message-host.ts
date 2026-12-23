import { followTopDialog, raiseHost } from '@ispa-tech/element-core'
import { onBeforeUnmount, onMounted, shallowRef, watch, type ShallowRef } from 'vue'

/**
 * Keep a fixed host of messages usable while a modal dialog is open: the dialog on top covers the page and makes it
 * inert, so the host is teleported into that dialog and back. Bind the result to a `<Teleport>` around the host.
 * `moved` runs after each move: a move drops the focus without a `focusout`.
 */
export function useTopDialog(host: () => HTMLElement | null, moved: () => void): ShallowRef<HTMLElement | null> {
  const dialog = shallowRef<HTMLElement | null>(null)
  let stop: (() => void) | null = null
  onMounted(() => {
    stop = followTopDialog((top) => (dialog.value = top))
  })
  watch(
    dialog,
    (now) => {
      const el = host()
      if (!el) return
      raiseHost(el, now !== null)
      moved()
    },
    { flush: 'post' },
  )
  onBeforeUnmount(() => {
    stop?.()
    stop = null
  })
  return dialog
}
