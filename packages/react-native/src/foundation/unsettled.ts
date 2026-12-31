// A press on a button takes the focus from no text field in React Native. So the field that a person is typing into stands here, and a press
// asks it first to become what it will be when it is left. Only one field has the focus at a time.

type Ask = (then: () => void) => boolean
let field: Ask | null = null

/** The field with the focus. `ask` settles its text; when the app hears a new value from it, it keeps `then` for after the next render. */
export function holdField(ask: Ask) {
  field = ask
  return () => {
    if (field === ask) field = null
  }
}

/** Settles the field with the focus, which keeps the focus and the keyboard. True when `then` runs later, with what the app knows by then. */
export const settleField = (then: () => void) => field?.(then) ?? false
