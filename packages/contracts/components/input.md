---
id: input
status: beta
summary: Single-line text field with an optional clear button, character count, password toggle, search button, and text attached before or after it.
anatomy: [root, addon-before, field, prefix, input, clear, count, suffix, visibility, addon-after, search, suggestion, apply]
api:
  props:
    modelValue: { type: string | number, default: null }
    defaultValue: { type: string | number, default: null }
    type: { type: string, default: text, values: [text, password, search, email, url, tel, number] }
    size: { type: string, default: base, values: [xs, sm, base, md, lg] }
    placeholder: { type: string, default: '' }
    disabled: { type: boolean, default: false }
    readonly: { type: boolean, default: false }
    maxlength: { type: number | string, default: null }
    allowClear: { type: boolean, default: false }
    showCount: { type: boolean, default: false }
    visibilityToggle: { type: boolean, default: true }
    addonBefore: { type: string, default: '' }
    addonAfter: { type: string, default: '' }
    status: { type: string, default: '', values: ['', error, warning] }
    suggest: { type: boolean, default: false }
    suggestDomains: { type: array }
  slots: [prefix, suffix, addonBefore, addonAfter]
  events: [update:modelValue, change, input, pressEnter, search, focus, blur]
states: [idle, hover, focus, disabled, readonly, error, warning]
keyboard:
  - { keys: [Enter], action: 'emit pressEnter; a search field also emits search with its text' }
  - { keys: [Tab], action: 'move to the next field: the clear and search buttons are not tab stops' }
  - { keys: [Enter, Space], action: 'on the show-password button: show or hide the password; the focus stays on the button' }
  - { keys: [Enter, Space], action: 'with a suggestion shown, the focused address button puts it in the field' }
aria:
  attributes: [aria-invalid, aria-describedby, aria-label, aria-pressed, aria-live, aria-atomic]
motion:
  - part: field
    property: [box-shadow, background-color]
    duration: fast
    curve: standard
    reduced: changes state at once
footprint: { width: fluid, height: '24px xs, 28px sm, 32px base, 36px md, 40px lg' }
strings:
  ispa.input.clear: Clear
  ispa.input.show_password: Show password
  ispa.input.search: Search
  ispa.input.email-suggest: Did you mean {email}?
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Input

A text field for one line. `v-model` holds its text.

## Value and events

- `update:modelValue` carries the text.
- `change` and `input` carry the native event, on every keystroke: a page that
  reads `$event.target.value` keeps working.
- While an input method composes (Vietnamese Telex, pinyin), nothing is emitted until the composition ends. The field keeps the
  text being composed when it renders again, and an Enter that confirms the composition is not a search. A field that loses the focus
  in the middle of a word emits the text as it is. In React `onChange` runs on every keystroke, as React does it, and `onPressEnter`
  and `onSearch` leave out the Enter of the input method.
  Limit in Vue: a submit in the middle of a composition with the focus still in the field, as by `requestSubmit()` in a script, sends the text from before it.
- A keyboard without a composition (UniKey, the Vietnamese keyboard of macOS in some fields) corrects a word by erasing and typing: each step is
  an event of its own. A page that searches on `input` waits a moment, or drops the answers of older texts.
- The text is never rewritten to another Unicode form: what was pasted is what is sent.
- `pressEnter` carries the keyboard event. With `type="search"`, Enter, the search button and the clear button
  also emit `search` with the text.
- `defaultValue` is the starting text when no value is bound.

## Parts

- `allowClear`: a button that empties the field, shown while it has a value and can be edited.
- `showCount`: the number of characters, as a person counts them (an emoji is one), and the limit with
  `maxlength`.
- `type="password"`: a button shows and hides the password and keeps the caret where it was. Its name stays
  "Show password" and `aria-pressed` says whether the password shows.
  `visibilityToggle="false"` leaves it out.
- `type="search"`: a search button closes the field.
- `prefix` and `suffix` slots sit inside the field. `addonBefore` and `addonAfter` (text or slot) are attached
  outside it.

The clear and search buttons are not tab stops: Tab goes from field to field, and the keyboard clears by selecting the text
and deleting it, and searches with Enter. The password button is a tab stop, because no key does its work.

## Email suggestion

With `type="email"` and `suggest`, the field checks what was typed when it loses the focus. If the part after the last
`@` is one or two edits away from a known mail domain (letters swapped, missing, doubled or wrong; `gmial.com` for
`gmail.com`), a line under the field says `ispa.input.email-suggest`, with `{email}` as a button holding the whole
corrected address. The button puts it in the field and gives the focus back to the field.

- The known domains are `gmail.com`, `yahoo.com`, `yahoo.com.vn`, `outlook.com`, `hotmail.com`, `icloud.com` and
  `live.com`. `suggestDomains` replaces the list.
- An address whose domain is on the list, a domain that is not near any listed one (`company.vn`), an empty value and a
  value without an `@` get no line.
- The line is in a polite live region that is in the page before the first suggestion. Typing takes the line away.
- It is a hint, never a rule: the field gets no error state, nothing is validated, and the form still submits whatever
  was typed. The `suggestEmailDomain` helper of the core package does the matching.
- With `suggest` on, the row of the field keeps its height and the line wraps under it. Without it nothing changes.

## In a form

The field tells the form item around it about every change and blur, through the plugin option `formField`.
Inside another form, pass that form's item context hook as `formField`; the item's rules then run, and its error state colours the field. `status` (`error` or `warning`) sets the state by hand
and wins over the form item.
The message the form item shows describes the native input (`aria-describedby`).

## Attributes

`class` and `style` go to the root. Everything else goes to the native input: `autocomplete`, `inputmode`,
`name`, `aria-*`, `data-*`, and listeners such as `@keydown`.

## Sizes

One scale for every control: `xs` 24px, `sm` 28px, `base` 32px (default), `md` 36px, `lg` 40px. A `base` input is
as tall as a `base` button. An unknown size renders as `base`.

## Expressive

Under `data-motion="expressive"` the focus outline grows in from 0 over `duration-fast` (150ms) instead of appearing at once. Nothing changes without the switch.
