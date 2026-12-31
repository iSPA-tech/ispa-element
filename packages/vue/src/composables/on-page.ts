import { getCurrentInstance, onMounted, ref, type Ref } from 'vue'

/**
 * Whether a panel may be placed elsewhere in the document. On a server there is no document, and while a page takes over the markup of
 * the server the first render has to be the same as there, so the panel comes after the mount. Anywhere else it is `true` from the start.
 */
export function useOnPage(): Ref<boolean> {
  // An element that is there before the first render is the server's.
  const onPage = ref(typeof document !== 'undefined' && !getCurrentInstance()?.vnode.el)
  onMounted(() => (onPage.value = true))
  return onPage
}
