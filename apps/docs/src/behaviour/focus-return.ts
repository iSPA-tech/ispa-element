// What every page of packages/gate/src/focus-return.spec.ts shares. A dialog is opened from a panel that closes, and a dialog closes in the
// update in which the area of its button starts to load. `how` is what loading does to that button.
export type FocusWindow = {
  /** The area starts or ends loading. The OK of the dialog "Save" starts it. */
  load: (on: boolean) => void
  /** The switch starts or ends loading. A press on it starts it. */
  busy?: (on: boolean) => void
}
/** `spin`: the area is inert under a ring. `disabled`: the button has the native attribute. `removed`: the button is taken out, and a new one is drawn later. */
export const how = () => new URLSearchParams(location.search).get('how') ?? 'spin'
export const expose = (tools: FocusWindow) => void Object.assign(window, tools)
