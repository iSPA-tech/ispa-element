---
"@ispa-tech/element-core": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-contracts": patch
---

A select, an auto-complete and a cascader ask the page for finished text only: while an input method composes, the text shows and filters the listed options, and `search` (`onSearch` in React) comes once, when the word is finished. An answer to the text before that arrives in between is not taken with Enter. In Vue the text of an input, a textarea or an auto-complete is no longer lost when the person leaves the field in the middle of a word and the browser does not end the composition first (Chromium does).

On Android most keyboards compose every word, so there a server search hears of a word at its end and not at each letter.
