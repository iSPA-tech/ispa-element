---
id: editable-text
status: beta
summary: Text that turns into a field when the visitor presses its pencil, and is saved with Enter or the Save button.
anatomy: [root, text, edit, input, save, cancel, error]
api:
  props:
    modelValue: { type: string, default: '' }
    label: { type: string }
    placeholder: { type: string, default: '' }
    maxlength: { type: number, default: 0 }
    required: { type: boolean, default: true }
    as: { type: string, default: span }
  slots: []
  events: [update:modelValue, save, cancel]
states: [display, editing, saving, error]
keyboard:
  - { keys: [Enter], action: 'in the field: save the text' }
  - { keys: [Escape], action: 'in the field or on its buttons: close without saving and move the focus back to the pencil' }
aria:
  attributes: [aria-label, aria-invalid, aria-describedby, aria-busy, aria-disabled]
motion:
  - { part: save, property: [rotate], duration: slower, curve: linear, reduced: static }
footprint: { width: fluid, height: 'one line of the text; the field takes the same line with a taller box of at most 40px' }
strings:
  ispa.editable-text.edit: Edit {label}
  ispa.editable-text.save: Save
  ispa.editable-text.cancel: Cancel
  ispa.editable-text.required: This field cannot be empty
  ispa.editable-text.saving: Saving…
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Editable text

For a title, a name or a short label that a signed-in visitor changes in place. For long text or several fields use a
form.

- `label` is required: the name of the field, used for the field itself and in the pencil's name ("Edit Project name").
- Display: the text (or `placeholder`, muted, when it is empty) in the element `as` (`span`, `p`, `div`, `strong`, `h1`
  to `h6`) and a small pencil button.
- Editing: a text field with the text selected, a Save button and a Cancel button. `maxlength` limits it; 0 means no
  limit.
- Enter saves. Escape closes without saving, in the field and on its two buttons, and the focus goes back to the pencil.
  Leaving the field saves, but only when the text changed and only when the focus went outside the component (moving to
  Save or Cancel does not count).
- The text is trimmed. A text equal to the old one closes without any `save`. An empty text with `required` (default)
  shows `ispa.editable-text.required` under the field and stays open; with `required` off an empty text is saved.
- Saving: Vue emits `save(value, done)` and the Blade view raises `ispa-editable-text-save` with `detail: { value, done }`.
  When something handles it, the field shows a spinner, is read-only and keeps its place until `done()` is called; the
  new text is then shown and the focus returns to the pencil. `done('message')` keeps the field open with the typed text
  and shows the message under it (`role="alert"`, linked with `aria-describedby`, `aria-invalid` on the field), and the
  focus goes back to the field. A failed save never closes the field and never puts the old text back.
- Nothing handles it: Vue has no `save` listener; in Blade the page does not call `event.preventDefault()` on the
  event. The text is then taken at once and the field closes. `update:modelValue` is emitted when the text is taken.
- While saving, Save and Cancel are inert (`aria-disabled`), a spoken "Saving…" is given, and a second save cannot start.
- `cancel` fires when the visitor cancels with Escape or the Cancel button, never after a save.
- Touch targets are 36px. At 320px the field and its two buttons share one line; with the text at 200% the field takes
  the whole line and the buttons stay beside it.

React Native and Flutter: another `value` that arrives while the text is edited or saved is another record. The edit ends, the
text is not saved, and the answer to the save that runs is dropped. The value that the edit began with, the text that was shown and
the text that is typed are the same record. Give each record its own `key`.

## Expressive

The spinner turns only while saving and is still under reduced motion. Nothing else moves.

Escape is taken only while the field is being edited; otherwise it reaches the drawer or dialog around the component.
Enter that confirms an input method's character does not save, and an Escape that drops it does not close the field. Leaving the window does not save, and a failed save does
not pull the focus back from another field.
