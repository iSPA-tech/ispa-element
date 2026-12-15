---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-card` and `<x-ispa::card>` take a `spotlight` option: a soft light and a thin edge highlight that follow the mouse over the card. It shows only under the expressive motion preset, on a device with a mouse or trackpad, and never under reduced motion; without those the card looks exactly as before. New core helper `trackPointer(el)` keeps the pointer position in `--x` and `--y`, and a new Alpine data component `ispaSpotlight` uses it for Blade.
