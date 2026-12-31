---
"@ispa-tech/element-core": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-vue": patch
"@ispa-tech/element-contracts": patch
---

**After Back, and in Firefox after a reload, a field no longer shows one value and sends another.** A browser that opens a page again puts the old values into the fields of server HTML and sends no event for it.

- HTML, Astro, Svelte, Blade without `x-model` and React and Vue with only `defaultValue` take the restored value over: the count, the clear button, the track of a slider, the row of a list, the chips and the mark of a strip fit the field again.
- Vue, React with `value` and Blade with `x-model` write the value of the page back into the field.
- Blade: a switch, a select, a picker and the others that post through a hidden input start with the value of the server, shown and sent.
- Nothing of this happens on a page that is opened in the ordinary way, nor for a control that the browser did not change: a value whose option or limit comes later stays, and controls of the page inside a group are left alone.
- No `input` or `change` is raised for it, so a filter that submits on change does not submit after Back.
- Blade: a text or a number that was typed before the scripts had started is counted and can be cleared. The text of an input, a password too, no longer stands a second time in the markup.
