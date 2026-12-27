// What every page of packages/gate/src/dialog-stack.spec.ts shares. A button of the page opens dialog A, one in A opens B, one in B opens C.
export type Name = 'a' | 'b' | 'c'
export type StackWindow = {
  /** Open these dialogs by code, in one update. */
  show: (...names: Name[]) => void
  /** Close these dialogs in one update, in this order where the page closes them one by one. */
  shut: (...names: Name[]) => void
  /** Show or hide the action bar. Plain HTML and Astro have none that closes. */
  bar?: (open: boolean) => void
}
export const expose = (tools: StackWindow) => void Object.assign(window, tools)
