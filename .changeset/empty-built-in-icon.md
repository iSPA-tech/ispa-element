---
"@ispa-tech/element-vue": patch
---

`i-empty` draws its default inbox icon without registration.

The Vue empty state asked the icon registry for `inbox-outline`, so an application that had not registered it got an empty circle in production and a warning in development. The inbox is now built in, as in React and Svelte; an application that registers `inbox-outline` keeps its own drawing.
