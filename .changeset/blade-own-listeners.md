---
"@ispa-tech/element-alpine": patch
---

Blade: a listener of the page under the name that a component uses itself no longer replaces the component's own. `<x-ispa::modal x-on:ispa-dialog-open.window="...">` did not open, with no error. Both listeners now run, each once. The same holds for `drawer`, `toggle-button`, `input`, `textarea`, `checkbox`, `chip-group`, `rate`, `otp-input`, `theme-switch`, `toast`, `back-to-top`, `share-button`, `float-button`, `editable-text`, `action-bar`, `save-status` and `command-palette`, and for `x-init` on `checkbox`, `command-palette` and `announcement-pill`.
