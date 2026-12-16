---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-embed` (and `<x-ispa::embed>`, `ispaEmbed` in `ispa-tech/element-blade`): a video, a map or any `https:` page in a frame that keeps its box. A video or a map shows a poster (a neutral panel for a map) and one button first, and loads nothing from the third party until the visitor presses it; the frame then takes the same box and the focus. Without JavaScript the button is a link to the original address. Every frame has a `title`, falling back to the provider string. Core gains `parseEmbed` (YouTube watch, short, live, shorts and embed addresses, Vimeo page addresses, Google Maps embed addresses), `embedFrameSrc`, `youtubePoster` and `mapSearchLink`; Blade has the same reading in `IspaTech\Element\Blade\Embed`.
