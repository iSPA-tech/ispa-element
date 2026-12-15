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
  events: [update:fileList, change, remove]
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
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
replaces:
  antd: a-upload
  props: { fileList: fileList, action: action, name: name, data: data, headers: headers, withCredentials: withCredentials, accept: accept, multiple: multiple, maxCount: maxCount, listType: listType, showUploadList: showUploadList, beforeUpload: beforeUpload, disabled: disabled }
  events: { change: change, remove: remove }
  slots: { default: default }
  unsupported: [customRequest, directory, openFileDialogOnClick, onPreview, onDownload, previewFile, isImageUrl, itemRender, method, progress, defaultFileList, onDrop, locale, iconRender]
also_replaces:
  - antd: a-upload-dragger
    props: { fileList: fileList, action: action, name: name, data: data, headers: headers, withCredentials: withCredentials, accept: accept, multiple: multiple, maxCount: maxCount, listType: listType, showUploadList: showUploadList, beforeUpload: beforeUpload, disabled: disabled }
    events: { change: change, remove: remove }
    slots: { default: default }
    adds: { dragger: '' }
    unsupported: [customRequest, directory, openFileDialogOnClick, onPreview, onDownload, previewFile, isImageUrl, itemRender, method, progress, defaultFileList, onDrop, locale, iconRender]
---

# Upload

The ant-design `a-upload` and `a-upload-dragger` (`dragger`). The default slot is what opens the file dialog: a button for
`a-upload`, or the content of the drop zone.

## Files

- `v-model:fileList` holds the files as ant-design does: `{ uid, name, size, type, status, percent, response, error, originFileObj }`.
  `status` is `uploading`, `done` or `error`; a file that `beforeUpload` kept back has no status.
- `change({ file, fileList })` fires when a file is added, when its progress or status changes, and when it is removed.
  A file read as `error` carries `response` (the answer of the server, parsed as JSON when it is) and `error`.
- `beforeUpload(file, fileList)` returns `false` to keep the file in the list without sending it (the page sends it
  itself), or a promise of that. A promise that rejects drops the file.
- `maxCount` of 1 replaces the file in the list; a larger number takes files until it is full.
- `accept` filters dropped files as well as the ones the dialog chooses.
- `data` is an object, or a function of the file that returns one. The file is sent as multipart form data under `name`,
  with `headers`, and `withCredentials` for cookies.
- `remove` fires before a file leaves the list. A file that is still uploading is aborted.

## List

`showUploadList` shows each file with its name, a progress bar while it uploads, a check when it is done, the reason when it
fails, and a remove button. `listType="picture"` adds a thumbnail of an image, made from the file.

## Drop zone

With `dragger` the whole zone is one button: Enter and Space open the file dialog, a drop adds the files, and the zone
marks itself while files are over it. The keyboard has everything the pointer has.

## Announcements

A live region announces each file when it starts, at 25% steps, when it is done and when it fails, in the words of
`strings`. A failure is announced at once (`role="alert"`) with the reason. The progress bar of each file is a
`progressbar` with its value.

## Expressive

No expressive effect of its own.
