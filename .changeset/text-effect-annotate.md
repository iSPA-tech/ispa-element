---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
---

`i-text-effect` and `<x-ispa::text-effect>` get the effect `annotate` with the props `mark` (`underline`, `circle`, `box` or `highlight`) and `color` (`primary`, `warning` or `danger`). The text stays a plain text node and a decorative svg draws the mark; under the expressive motion preset the stroke draws in once when the element is revealed, otherwise it is drawn at once. New core export `ANNOTATE_PATHS`.
