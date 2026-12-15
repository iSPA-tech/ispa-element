---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
'@ispa-tech/element-tokens': minor
---

`i-tabs` and `<x-ispa::tabs>` take an `autoplay` option (and `interval`, default 6000 ms): the tabs move on by themselves, with a pause and play button after the tab bar and a thin timer under the chosen tab. A click or key press on the tab bar stops it for good, it waits while the pointer or the focus is in the panel and while the page is in the background, and it never runs under reduced motion. Without the option the tabs render exactly as before. New token `--animate-tab-timer`; the Alpine data component `ispaTabs` reads the same two options.
