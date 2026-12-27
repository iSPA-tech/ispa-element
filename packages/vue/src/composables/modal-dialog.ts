import { modalDialog, type ModalDialogOptions } from '@ispa-tech/element-core'
import { nextTick, onBeforeUnmount, watch } from 'vue'

export { applyImportant, cssLength, keepFocus, lockBodyScroll, onDialogEscape } from '@ispa-tech/element-core'

/** The modal dialog of the core, kept in step with a Vue component. */
export function useModalDialog(options: Omit<ModalDialogOptions, 'settled'>) {
  const { setDialog, sync, destroy, onCancel, onMousedown, onClick } = modalDialog({ ...options, settled: (fn) => void nextTick(fn) })
  watch(options.open, sync, { flush: 'post' })
  onBeforeUnmount(destroy)
  return { setDialog: (el: unknown) => setDialog(el as HTMLDialogElement | null), onCancel, onMousedown, onClick }
}
