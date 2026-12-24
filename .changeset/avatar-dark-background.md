---
'@ispa-tech/element-tokens': patch
'@ispa-tech/element-core': patch
'@ispa-tech/element-vue': patch
---

Avatar, in Vue and Blade: the disc behind the initials is there in dark mode. It had the colour of the page, so only the letters were left. It reads the new token `--color-avatar`: `--color-surface-sunken` in light mode, as before, and `base-600` in dark mode.
