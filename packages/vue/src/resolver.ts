import { COMPONENT_NAMES } from './component-names'

export const PACKAGE_NAME = '@ispa-tech/element-vue'

export type ResolvedComponent = { name: string; from: string }
/** Shape accepted by unplugin-vue-components resolvers. */
export type ComponentResolver = (name: string) => ResolvedComponent | undefined

const toPascal = (name: string) =>
  name.includes('-') ? name.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('') : name

/** Maps `i-segmented` or `ISegmented` to the package export; anything not exported resolves to undefined. */
export function IspaElementResolver(exported: readonly string[] = COMPONENT_NAMES): ComponentResolver {
  const known = new Set(exported)
  return (name) => {
    const pascal = toPascal(name)
    return known.has(pascal) ? { name: pascal, from: PACKAGE_NAME } : undefined
  }
}
