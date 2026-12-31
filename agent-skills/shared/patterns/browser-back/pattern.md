---
title: Form values after Back, a reload or autofill
summary: What a browser puts back into fields, and what the page has to do.
en: [browser back, values after back, back button old values, page cache, bfcache, reload keeps values, autofill, password manager]
vi: [bấm back, quay lại trang, nút quay lại của trình duyệt, tải lại trang mất dữ liệu, tự điền mật khẩu]
group: Navigation
---

## Dependencies

- 2026.12.26 or newer for the components; before it a field could show one value and send another after Back.

## Behaviour

- Browsers put values back without any event. A field that the browser owns (Blade without `x-model`, HTML, Astro, React `defaultValue`) keeps the value that came back. A field of a page model (`v-model`, `x-model`, `value`) shows the value of the model again.
- A page from the page cache comes back as it was. `send-once` is open again.
- `lookup contract form --body` has what each way to submit checks, and what only the server can check.

## Accessibility

- Nothing to add.

## Common mistakes

- Waiting for a `change` event after Back: there is none. Read the fields at `pageshow`.
- Relying on the browser to refuse a second order after Back: the server does that.
- `autocomplete="off"` on a sign-in form: password managers need `username` and `current-password`.
