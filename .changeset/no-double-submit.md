---
"@ispa-tech/element-core": patch
"@ispa-tech/element-html": patch
"@ispa-tech/element-alpine": patch
"@ispa-tech/element-react": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
"@ispa-tech/element-vue": patch
---

A form is not sent twice while its submit button is loading, on every web platform.

What changes for a page:

- HTML, Svelte, Astro, React and Blade (Alpine): while a submit button of a form is loading (`aria-busy="true"`), the form is not sent through another submit button, the Enter key in a field or `requestSubmit()`, and the page's `submit` handlers do not run. This was so in Vue already. The whole form waits: with "Draft" and "Publish" in one form, "Draft" does not send it while "Publish" is loading. Other forms are not affected, the click that turns loading on still sends the form, and the form can be sent again as soon as loading ends or the button is gone. `form.submit()` raises no event and is not stopped.
- A page that turns loading on and only later calls `requestSubmit()` itself, for example after a check on the server, turns loading off before that call.
- Vue: the button uses the same shared code. Any busy submit button of the form now counts, also a plain `<button type="submit" aria-busy="true">` on a page with a submit `i-button`.
- Core: `guardBusySubmit(node)` is new. It does this for the document or shadow root of `node`, and returns the function that takes it away.
