import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { currentDay } from './use-today'

/**
 * Loads data for `key` and loads again when the key changes. Only the newest request is heard: the answer of an
 * older one is dropped. A failed request keeps the last good data. `answered` is the key that `data` belongs to.
 */
export function useLoader<T>(key: () => string, load: () => Promise<T>) {
  const data = shallowRef<T>()
  const answered = ref('')
  const loading = ref(true)
  const failed = ref(false)
  let latest = 0

  /** `quiet` keeps what is on screen usable meanwhile, for a refresh after a change. */
  async function reload(how: { quiet?: boolean } = {}) {
    const request = ++latest
    const asked = key()
    if (!how.quiet) loading.value = true
    failed.value = false
    try {
      const result = await load()
      if (request !== latest) return
      data.value = result
      answered.value = asked
    } catch {
      if (request !== latest) return
      failed.value = true
    }
    loading.value = false
  }

  watch(key, () => void reload(), { immediate: true })
  // What is late or due today changes with the day.
  watch(currentDay, () => void reload({ quiet: true }))
  onBeforeUnmount(() => latest++)
  return { data, answered, loading, failed, reload }
}
