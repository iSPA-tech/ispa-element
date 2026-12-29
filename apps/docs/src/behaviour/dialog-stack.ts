// What every page of packages/gate/src/dialog-stack.spec.ts and modal-inert.spec.ts shares. A button of the page opens dialog A, one in A opens B, one in B opens C.
// B also holds a popover, a select, a date picker and a time picker: their panels have to stay usable while B is on top.
export type Name = 'a' | 'b' | 'c'
export type StackWindow = {
  /** Open these dialogs by code, in one update. */
  show: (...names: Name[]) => void
  /** Close these dialogs in one update, in this order where the page closes them one by one. */
  shut: (...names: Name[]) => void
  /** Take this dialog off the page, also while it is open: the component goes away. */
  drop: (name: Name) => void
  /** Show or hide the action bar. Plain HTML and Astro have none that closes. */
  bar?: (open: boolean) => void
}
export const expose = (tools: StackWindow) => void Object.assign(window, tools)
