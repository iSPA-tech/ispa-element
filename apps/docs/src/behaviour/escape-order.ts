// What every page of packages/gate/src/escape-order.spec.ts shares: floating panels, and a dialog that a script opens over them.
export type EscapeWindow = {
  /** Open or close the dialog "Dialog" from a script, as a page does on a timer or a message of the server: the panels stay open. */
  show: (open: boolean) => void
}
export const expose = (tools: EscapeWindow) => void Object.assign(window, tools)
