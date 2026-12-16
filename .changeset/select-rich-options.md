---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

Options of `i-select` and `<x-ispa::select>` take `description` (a second line) and `avatar` (an image URL, or an empty string for initials). In the list an option is a 48px row with a 24px round picture, the label and the description muted under it; the highlighted option is read as "label, description". The chosen value shows the label only, a tag in `multiple` and `tags` mode also shows a 16px avatar, and the default search also matches the label and the description, so typing a username finds the person. The Blade combobox (search, several values, tags) takes the same keys; its native single `<select>` shows the label only. Options without these keys render exactly as before.
