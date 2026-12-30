---
"@ispa-tech/element-vue": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-core": patch
"@ispa-tech/element-contracts": patch
---

**The date and time pickers no longer send a value that nobody chose.**

- A day that `disabledDate` blocks is refused by **OK** and by Enter in the other field too. The panel opens on today, so **OK** could take a blocked today. HTML, Astro and Svelte refuse a day outside `min` and `max` in the same way, chosen or typed, also with `novalidate` and for a quarter or a year.
- An end of a range that the page disabled keeps its value. It was swapped with an earlier typed end, and cleared by a new start. A pair in the wrong order is now refused with "The end is before the start".
- React: `requestSubmit()` straight after a choice, from an effect, a transition or a handler that sets the state later, waits until the page has rendered the new value.
- A time without a date (`02:30`) is sent as it is written on the day of a clock change too. Alpine and Blade sent 03:30.
- `DD/MM/YYYY` takes the day on which the clocks change at midnight, as in Beirut, Cairo and Santiago. It was refused as a day that does not exist.
- HTML, Astro and Svelte: a pair of times that the page wrote in the wrong order is marked and sent, as in the other packages. It was left out of the form without a word.
- A change to another window while a choice is being made no longer reads the field as left.
- A press on Save that waits for the page to render the new value is no longer lost: the browser ignored the second submit while it was still handling the press.
