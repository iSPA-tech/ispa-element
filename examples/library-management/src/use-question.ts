import { confirm, type ConfirmConfig, type ConfirmHandle } from '@ispa-tech/element-vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'

/**
 * A question about a record of this screen. Back and Forward close it: it would otherwise stay over another screen or
 * another page of the list, and its answer would change a record that is no longer in sight.
 */
export function useQuestion() {
  let open: ConfirmHandle | undefined
  const drop = () => open?.destroy()
  onBeforeRouteLeave(drop)
  onBeforeRouteUpdate(drop)
  return (config: ConfirmConfig, ask: (config: ConfirmConfig) => ConfirmHandle = confirm) => void (open = ask(config))
}
