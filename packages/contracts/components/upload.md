---
id: upload
status: beta
summary: Chooses files with a button or a drop zone, sends them to a server with progress, and lists them with their state.
anatomy: [root, trigger, input, zone, list, file, thumbnail, name, progress, status, remove, live]
api:
  props:
    fileList: { type: array, default: null }
    action: { type: string, default: '' }
    name: { type: string, default: file }
    data: { type: object | function, default: null }
    headers: { type: object, default: null }
    withCredentials: { type: boolean, default: false }
    accept: { type: string, default: '' }
    multiple: { type: boolean, default: false }
    maxCount: { type: number, default: null }
    listType: { type: string, default: text, values: [text, picture] }
    showUploadList: { type: boolean, default: true }
    beforeUpload: { type: function, default: null }
    disabled: { type: boolean, default: false }
    dragger: { type: boolean, default: false }
  slots: [default]
  events: [update:fileList, change, remove, reject]
states: [idle, dragging, uploading, done, error, disabled, focus-visible]
keyboard:
  - { keys: [Enter, Space], action: 'on the drop zone: open the file dialog' }
  - { keys: [Enter, Space], action: 'on the button in the default slot: its own click opens the file dialog' }
  - { keys: [Tab], action: 'the zone, then the remove button of each file' }
aria:
  role: button
  attributes: [aria-disabled, aria-describedby, aria-label, aria-live, aria-busy, aria-valuenow, aria-valuemin, aria-valuemax]
motion:
  - part: progress
    property: [translate]
    duration: base
    curve: standard
    reduced: changes at once
  - part: zone
    property: [background-color, border-color]
    duration: fast
    curve: standard
    reduced: changes at once
footprint: { width: fluid, min_width: 'the zone is 100% wide with 24px of padding' }
strings:
  ispa.upload.files: Files
  ispa.upload.remove: 'Remove {name}'
  ispa.upload.uploading: '{name}: uploading'
  ispa.upload.progress: '{name}: {percent}%'
  ispa.upload.done: '{name}: uploaded'
  ispa.upload.error: '{name}: upload failed'
  ispa.upload.error_detail: '{name}: upload failed, {message}'
  ispa.upload.failed: Upload failed
  ispa.upload.rejected_type: '{name}: this file type is not accepted'
  ispa.upload.rejected_count: '{name}: not added, the file limit is {max}'
  ispa.upload.rejected_replaced: '{name}: not added, because the list of files changed. Choose it again'
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Upload

The default slot is what opens the file dialog: a button, or, with `dragger`, the content of the drop zone.

## Files

- `v-model:fileList` holds the files: `{ uid, name, size, type, status, percent, response, error, originFileObj }`.
  `status` is `uploading`, `done` or `error`; a file that `beforeUpload` kept back has no status.
- `change({ file, fileList })` fires when a file is added, when its progress or status changes, and when it is removed.
  A file read as `error` carries `response` (the answer of the server, parsed as JSON when it is) and `error`.
- `beforeUpload(file, fileList)` returns `false` to keep the file in the list without sending it (the page sends it
  itself), or a promise of that. A promise that rejects drops the file.
- `maxCount` of 1 replaces the file in the list, only after the new file is accepted and has passed `beforeUpload`; a
  larger number takes files until it is full.
- A drop follows the dialog: without `multiple` (or a `maxCount` above 1) it takes the first file only.
- Checks that run at the same time keep to the rules: with a `maxCount` of 1 an older choice never replaces a newer one, a larger
  `maxCount` is counted again when the check answers (`reject` with `count`), and nothing is sent once the control has left the page.
  A check that began before the page put the files of another record in the list, emptied it, or reset the form drops its file. In the first two cases the line under the control names each file that was dropped, and `reject` has it with `replaced`:
  a list that the page loads late takes the place of what was chosen in the meantime, so disable the upload until the list is there. Two records without a file look the same:
  give the upload a `:key` with the id of the record.
- A `fileList` that the page sets to `null` or `undefined` is an empty list. A file that the page adds or takes away in place (`push`, `splice`) is seen too.
- `beforeUpload` may resolve with a Blob to send in place of the file; it is sent under the name of the chosen file.
- `accept` filters dropped files as well as the ones the dialog chooses. `*` takes every file. Refused files are never listed: a line under
  the control says why, and `reject(files, reasons)` hands them to the page, with `type`, `count` or `replaced` for each.
- `data` is an object, or a function of the file that returns one. The file is sent as multipart form data under `name`,
  with `headers`, and `withCredentials` for cookies.
- `remove` fires before a file leaves the list. A file that is still uploading is aborted.

## Sent with the form in Blade

With an `action` the form posts the answer of the server for each finished file. While a file still goes up the form is refused: the reason
stands under the list and names the files, and the focus goes to the button or the drop zone. The end of the upload, or removing the file, opens
the way. Without a list (`:show-upload-list="false"`) a button beside the reason cancels the uploads. A closed panel or a tab around the upload opens to show the reason. `novalidate` on the form does not matter; a button with `formnovalidate` skips this check and sends the form without the file, with its `submit` event. A file whose upload
failed does not hold the form: it stays in the list with its reason and is **not posted**, and so is one whose answer has no `path`, `url` or `id`.
`form.submit()` in a script raises no event at all, so nothing can refuse it. In Vue the states are in `fileList`, and the page decides.

## Without an action in Blade

The files stay in the native input and post with the form. The input always holds what the list shows: a dropped file joins it, a
removed file leaves it, and a file that `accept` or `maxCount` leaves out is not posted. The dialog replaces the files of the input,
as a native file input does; a drop adds to them, or replaces the one file without `multiple`.

A reset of the form brings the list back to the files the server gave, with or without an `action`; an upload that still runs is stopped.

## List

`showUploadList` shows each file with its name, a progress bar while it uploads, a check when it is done, the reason when it
fails, and a remove button. The name is a link when the file has a `url` that is safe
to open (`safeHref`: no `javascript:`, `vbscript:` or `data:`). `listType="picture"` adds a thumbnail of an image, made from the file.

## Drop zone

With `dragger` the whole zone is one button: Enter and Space open the file dialog, a drop adds the files, and the zone
marks itself while files are over it. The keyboard has everything the pointer has.

## Announcements

A live region announces each file when it starts, at 25% steps, when it is done and when it fails, in the words of
`strings`. A failure is announced at once (`role="alert"`) with the reason. The progress bar of each file is a
`progressbar` with its value.

## Expressive

No expressive effect of its own.
