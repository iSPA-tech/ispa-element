---
id: password-strength
status: beta
summary: A four-segment meter and a checklist that tell the visitor how strong the password they are typing is, without ever blocking the form.
anatomy: [root, label, level, meter, segment, fill, rules, rule, rule-icon]
api:
  props:
    value: { type: string, default: '' }
    for: { type: string, default: '' }
    minLength: { type: number, default: 8 }
    rules: { type: array, default: [length, lower, upper, number, symbol] }
    id: { type: string, default: '' }
  slots: []
  events: []
states: [empty, weak, fair, good, strong, met, unmet]
keyboard: []
aria:
  attributes: [aria-live, aria-hidden]
motion:
  - { part: fill, property: [opacity], duration: fast, curve: --ease-standard, reduced: appears at once }
footprint: { width: fluid, height: 'about 28px for the label and the bar, then 20px for each rule' }
strings:
  ispa.password-strength.label: Password strength
  ispa.password-strength.weak: Weak
  ispa.password-strength.fair: Fair
  ispa.password-strength.good: Good
  ispa.password-strength.strong: Strong
  ispa.password-strength.length: At least {n} characters
  ispa.password-strength.lower: A lowercase letter
  ispa.password-strength.upper: An uppercase letter
  ispa.password-strength.number: A number
  ispa.password-strength.symbol: A symbol
  ispa.password-strength.met: met
  ispa.password-strength.unmet: not met
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Password strength

Inspired by Lucian UX/UI Prompt #036 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#036

Put it under a password field. It only informs: it never disables the button and never rejects a value, so the server
stays the one that enforces the password policy.

- `value`: the password to judge (Vue). The `for` prop gives the id of the input instead; the meter then follows what
  is typed into it (in Blade this is the way, through Alpine on `input`). Give the meter an `id` and point the input's
  `aria-describedby` at it.
- `minLength`: the number for the length rule (default 8).
- `rules`: the ids of the rows to show, from `length`, `lower`, `upper`, `number` and `symbol` (default all five). The
  level is always judged by all five rules, whichever rows are shown.
- Level: empty value shows no level and four empty segments. Otherwise the level is the number of rules met minus one,
  from 1 (Weak) to 4 (Strong), and never above Weak while the length rule is not met. The segments fill up to the
  level, in danger, warning, warning and success colour.
- The level word sits in a polite live region and is empty while the value is empty, so a screen reader hears it when
  the level changes. Each rule has an icon and a visually hidden word, "met" or "not met"; colour is never the only
  signal.
- Letters are compared with their own upper and lower case, so Vietnamese letters with diacritics count as letters. A
  value of only spaces never counts as a letter, number or symbol.
