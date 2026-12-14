import { getCurrentInstance, type Component } from 'vue'
import { useIspaConfig } from '../config'

/**
 * The application's RouterLink, or undefined when links must be plain anchors.
 * The package never imports vue-router: it uses the component the application registered, and only when the
 * plugin option `router` is true. Call during setup.
 */
export function useRouterLink(): Component | undefined {
  const registered = getCurrentInstance()?.appContext.components.RouterLink as Component | undefined
  return useIspaConfig().router ? registered : undefined
}
