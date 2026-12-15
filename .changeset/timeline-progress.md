---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

`i-timeline` and `<x-ispa::timeline>` take a `progress` option: under the expressive motion preset the line fills in the brand colour as the page is read, and each item lights up (`data-state="lit"`, otherwise `idle`) once its dot passes the middle of the screen; over the last half-screen of the page the line moves down so the last item always lights. Without the motion switch, under reduced motion and without JavaScript every item is lit and the line is full. Without the option the timeline renders exactly as before. New core helpers `timelineProgress` and `watchTimeline`, and a new Alpine data component `ispaTimeline` for Blade.
