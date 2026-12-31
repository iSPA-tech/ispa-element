---
title: File upload
summary: Choose files, upload with progress and refuse bad ones early.
en: [file upload, upload file, attach files, upload with progress]
vi: [tải tệp lên, đính kèm tệp, tải ảnh lên]
vue: [alert, button, upload]
react: [alert, button, progress]
no_blade: Blade has `x-ispa::upload`, but no tested Blade pattern was written for it.
group: Forms
---

## Dependencies

- Props: `action`, the upload address, or `send(file, progress, signal)` when your own client sends. A real app adds the CSRF header.
- React has no upload component: the file is a native input with `IProgress` for each file, and `action` is sent with `XMLHttpRequest`.

## Behaviour

- Wrong type and count are refused by the component; size is checked in `before-upload`.
- A failed file stays listed as an error. In React it has Retry; in Vue it can be removed and chosen again.
- Removing a file that is being sent stops its request; leaving the page stops all of them.

## Accessibility

- The button opens the chooser by keyboard. Progress is shown as a bar and as words, and refusals are alerts.

## Known limits

- No drag and drop in React, no resumable or chunked upload, no preview of images.

## Common mistakes

- Trusting `accept` and the size check: the server must check again.
- Saving the parent form while files are still uploading.
