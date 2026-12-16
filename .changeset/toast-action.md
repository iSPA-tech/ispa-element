---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

A message can carry an `action: { label, onClick?, event? }`: `message.success({ content: 'Post deleted', action: { label: 'Undo', onClick } })`, or `$ispaToast.success({ content, action: { label, event } })` in Blade. The text button sits before the dismiss button; activating it runs `onClick`, dispatches `event` on `window`, then dismisses the message. A message with an action stays at least 10 seconds (a sticky one stays sticky) and is not removed while the focus is inside it. New core helper `runToastAction`.
