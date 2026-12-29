---
'@ispa-tech/element-alpine': patch
---

`ispaTimePicker` with `range` takes `allowOvernight`, which keeps an end before the start and says "Next day", and `autoSwap`: true swaps the two and says "Swapped", false refuses the pair, marks the end and posts neither end until the two are in order. Without either option the two still swap without a word.

The Blade package (`ispa-tech/element-blade`), which has no changelog of its own, changes with it:

- `<x-ispa::tree>` without nodes says "No data"; the slot `empty` replaces the text. A page that had its own message beside the tree shows two until it moves the message into the slot. A tree that loads its nodes later shows the text until they arrive.
- `<x-ispa::icon>` takes `label`, which names an icon that has no text beside it.
- `<x-ispa::embed :youtube-poster="false">` does not load the picture of the video from i.ytimg.com.
- New keys in the language files: `tree.empty`, `timepicker.next_day`, `timepicker.swapped`, `timepicker.end_before_start`, `rating_summary.review` and `rating_summary.star`. A page that published these files should add them.
