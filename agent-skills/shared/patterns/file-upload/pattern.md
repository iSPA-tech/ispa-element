---
title: File upload
summary: Choose files, upload with progress and refuse bad ones early.
en: [file upload, upload file, attach files, upload with progress]
vi: [tải tệp lên, đính kèm tệp, tải ảnh lên]
vue: [alert, button, upload]
no_react: `@ispa-tech/element-react` 2026.12.25 has no upload component.
no_blade: Blade has `x-ispa::upload`, but no tested Blade pattern was written for it.
group: Forms
---

## Dependencies

- Prop: `action`, the upload address. A real app adds the CSRF header through `headers` or `data`.

## Behaviour

- Wrong type and count are refused by the component; size is checked in `before-upload`.
- A failed file stays listed as an error and can be removed and chosen again; there is no retry button.

## Accessibility

- The button opens the chooser by keyboard; the component announces progress and refusals.

## Common mistakes

- Trusting `accept` and the size check: the server must check again.
- Saving the parent form while files are still uploading.
