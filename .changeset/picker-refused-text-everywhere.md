---
"@ispa-tech/element-react": minor
"@ispa-tech/element-html": minor
"@ispa-tech/element-svelte": minor
"@ispa-tech/element-astro": minor
"@ispa-tech/element-alpine": minor
"@ispa-tech/element-core": minor
"@ispa-tech/element-css": patch
"@ispa-tech/element-contracts": patch
---

**React, HTML, Astro, Svelte, Alpine and Blade: text that a date or time picker cannot take stays in the field with the reason, and the form does not send the old value in its place.** Before, the field went back to the last accepted value without a word, so `31/02/2027` followed by Save sent the date from before. Vue has done this since 2026.12.24.

- Text that does not fit `format`, a day that does not exist, a blocked day, one end of a pair without the other, and with the swap off an end before the start are refused. The input is marked invalid, the reason is under it and is its custom validity, and the submit is stopped, also with `novalidate`. In HTML, Astro, Svelte, Alpine and Blade the old value is not in the form data either.
- A choice in the open panel that **OK** has not confirmed is sent by a press on Save, by Enter and by a submit from a script. Half a pair stops the submit. Escape drops it. **Migration:** a press on the empty page used to drop the choice and now takes it, as leaving the field does; a Cancel button of the page has to write the old value back.
- For a page that sends without a form, the reason comes with `onTextError` (React), `ontexterror` (Svelte), the event `ispa:text-error` of the tag (HTML, Astro) or `text-error` (Alpine, Blade), and an empty string when it ends. Save only while it is empty.
- Escape in the closed field brings the accepted value back. A new day for the end of a range with a time keeps the time of that end in HTML, Astro and Svelte. A reset of the form brings the first value of a Blade picker back.

Not stopped: a button with `formnovalidate`, and `form.submit()` in a script.

Blade: text from `old()` that is no date stays in the field and stops the next submit, where it was posted as an empty value. Views of the four pickers that a site has published keep working but show no message: publish them again. The new texts are `datepicker.blocked`, `datepicker.invalid`, `datepicker.choose`, `rangepicker.incomplete`, `timepicker.invalid` and `timepicker.incomplete`, in English and Vietnamese. Plain HTML pages have the same keys with the prefix `ispa.`.
