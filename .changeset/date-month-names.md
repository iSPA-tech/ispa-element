---
"@ispa-tech/element-core": patch
---

`parseDate` reads month names back. With `MMMM` or `MMM` in the format it takes the name that `formatDate` writes in the same locale (new last argument, `en-US` by default), in upper or lower case; before, every text in such a format was refused. A text that two dates fit is now refused instead of guessed: `111 2026` in `DM YYYY` is 1 November or 11 January. Formats with something between the numbers read what they read before.
