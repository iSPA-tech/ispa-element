---
title: Typing Vietnamese and other input methods
summary: Search, Enter and values while Telex or pinyin composes a word.
en: [typing vietnamese in a select, input method, ime, telex, composition, enter confirms while typing, pinyin, android keyboard search]
vi: [gõ tiếng việt, gõ telex trong select, bộ gõ, gõ có dấu, đang gõ dở bị chọn, bàn phím điện thoại]
group: Forms
---

## Dependencies

- 2026.12.26 or newer. In 2026.12.25 and older an Enter that only ends a word can choose an option or add a tag, in Safari above all.

## Behaviour

- While a word is composed, Enter, Escape and the arrows belong to the input method: nothing is chosen, closed or saved.
- `search` (`onSearch`) comes at the end of the word, or when the text has stood still for 400 ms, as phone keyboards compose every word.
- `IInput` and `ITextarea` of Vue give the value at the end of the word, as `v-model` does on a native field.

## Accessibility

- Nothing to add.

## Common mistakes

- A key handler of the page without `if (event.isComposing || event.keyCode === 229) return`. The second part is for Safari.
- Comparing names with `===`: letters can be stored with their marks apart. Compare `text.normalize('NFC')` on both sides, on the server too.
- Searching at every key without `options-for`: see `lookup pattern remote-select`.
