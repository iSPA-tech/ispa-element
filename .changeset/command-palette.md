---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-command-palette` (and `<x-ispa::command-palette>`, `ispaCommandPalette` in `ispa-tech/element-blade`): a search box in a native dialog that finds a page or an action as you type and runs it with the keyboard. Ctrl or Cmd with K opens it (`hotkey` changes or turns that off), search ignores case and accents (`dao` finds "Đào tạo"), results can be grouped, and Escape gives the focus back. Core gains `foldText`, `filterCommands` and `matchesHotkey`.
