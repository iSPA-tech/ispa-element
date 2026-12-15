# @ispa-tech/element-alpine

## 2026.13.0

### Minor Changes

- 6e496ba: New `i-action-bar` (and `<x-ispa::action-bar>`, `ispaActionBar` in `ispa-tech/element-blade`): a bar pinned to the bottom of the window for "you have unsaved changes" or "{n} selected", with the page's own buttons in an `actions` slot. Closed it is `hidden` and `inert`; it never takes focus and ignores Escape. In Blade, send `ispa-action-bar` with `{ open, count }` to open, close or update it.
- 56314ec: New `i-banner` (and `<x-ispa::banner>`, `ispaBanner` in `ispa-tech/element-blade`): the shared frame for an announcement strip, a cookie or consent notice and a corner pop-up. It is fixed to the window, remembers a dismissal in local storage (optionally for a number of days) and never carries legal text of its own; the site supplies the words and the buttons. Core gains the banner storage helpers.
- 111005e: New `i-carousel` and `i-carousel-item` (and `<x-ispa::carousel>`, `<x-ispa::carousel-item>`, `ispaCarousel` in `ispa-tech/element-blade`): a native scroll-snap strip with `perView` 1 to 3, arrows, dots, `loop`, `aspect` and `v-model`. Autoplay is off by default; when on, a pause button is always shown, and the carousel stops while hovered, focused or hidden and never starts under reduced motion. Core gains `createCarousel`.
- 75eb92c: New `i-command-palette` (and `<x-ispa::command-palette>`, `ispaCommandPalette` in `ispa-tech/element-blade`): a search box in a native dialog that finds a page or an action as you type and runs it with the keyboard. Ctrl or Cmd with K opens it (`hotkey` changes or turns that off), search ignores case and accents (`dao` finds "Đào tạo"), results can be grouped, and Escape gives the focus back. Core gains `foldText`, `filterCommands` and `matchesHotkey`.
- f972add: New `i-copy-button` (and `<x-ispa::copy-button>`, `ispaCopyButton` in `ispa-tech/element-blade`): a button that copies a `value` or the text of a `target` element, shows Copied with a check for a moment and announces it through a polite live region. It falls back to `execCommand('copy')` outside a secure context and, when both fail, shows a failed label and selects the target text. Core gains `copyText`.
- a7841d7: New `i-image` (and `<x-ispa::image>` with the `ispaImage` Alpine data in `ispa-tech/element-blade`): a picture whose box exists before the file arrives (`width` and `height`, or `ratio`; a missing size warns in Vue and throws in Blade), lazy by default and eager with `fetchpriority="high"` for the `priority` picture, a skeleton or blur placeholder that fades out under the expressive layer, an error fallback, and `srcset`/`sizes` passthrough. The picture itself is never hidden before it loads. Core gains `watchImage`, which also catches a picture that finished before the script started.
- 43e4593: New `i-lightbox` (and `<x-ispa::lightbox>`, `ispaLightbox` in `ispa-tech/element-blade`): a thumbnail grid whose thumbnails are real links to the full images, opening a native `<dialog>` with previous and next (wrapping), a counter, caption, swipe, zoom and Escape that returns focus to the thumbnail. The full file is requested only when it opens. Core gains `wrapIndex`, `nextZoom` and `swipeDirection`; Alpine exports `lockBodyScroll` from its dialog module.
- 460f1c1: New `i-logo-marquee` (and `<x-ispa::logo-marquee>`, `ispaMarquee` in `ispa-tech/element-blade`): customer logos as a wrapped static grid by default, or an endless slow loop with `autoplay`, always with a pause button, paused on hover and focus, off under reduced motion. The track is written twice (the copy is `aria-hidden` and `inert`) so it needs no measuring. Tokens gain `--animate-marquee`.
- 13bc28e: New `i-otp-input` (and `<x-ispa::otp-input>`, `ispaOtp` in `ispa-tech/element-blade`): one real field for a verification code, drawn as separate boxes. Typing, pasting ("12 34-56" gives `123456`), autofill from a text message and Backspace all work on that single field; `complete` fires once per finished code. Numeric or alphanumeric, optional masking, six boxes fit in 320px. Core gains `sanitizeOtp` and `activeCell`.
- a5de321: New `i-plan-compare` (and `<x-ispa::plan-compare>`, `ispaPlanCompare` in `ispa-tech/element-blade`): a real table that compares plans feature by feature, with grouped rows, a highlighted plan, a "Show differences only" switch and an optional seat calculator that totals `price + seatPrice × seats` for each plan. The table scrolls sideways inside its own labelled region, so a narrow screen never scrolls the page.
- 315343c: New `i-rating-summary` (and `<x-ispa::rating-summary>`, `ispaRatingSummary` in `ispa-tech/element-blade`): the average score, read-only stars, the review count and a bar for each star level. With `filterable` each row is a button that picks a star level (and clears it on a second press). Optional `AggregateRating` structured data through `jsonLd` and `itemReviewed`.
- f972add: New `i-text-effect` (and `<x-ispa::text-effect>`, `ispaTextEffect` in `ispa-tech/element-blade`): a headline whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword. The full text is real text in the server HTML and is never hidden by a bare class; an element already on screen (the LCP headline) is shown at once and only an element below the fold waits for its reveal; every motion class is behind the expressive variant. The rotating keyword is off by default and has a pause button when it runs; it never runs under reduced motion. Core gains `createRotator`; Vue gains the `useReveal` composable.
- 7cb51a5: New `i-toc` (and `<x-ispa::toc>`, `ispaToc` in `ispa-tech/element-blade`): a table of contents of real links to the headings of a long page. The heading being read gets `aria-current="location"`, a click scrolls and updates the address bar, and under 1024px the list sits behind a button (without JavaScript it stays open). Core gains `observeHeadings`.

### Patch Changes

- f9ca9fe: Blade tabs gain the expressive sliding indicator that `i-tabs` has: under `data-motion="expressive"` (line type, no reduced motion) `ispaTabs` shows the line under the chosen tab and slides it to the next one, re-placing it when the tabs resize (a web font arriving). Without the switch the markup and the look are unchanged. The Blade table's selected-row tint now fades in 150ms under the switch, as the Vue table does (`ispa-tech/element-blade`).
- 9335c54: Segmented, pricing-toggle and upload no longer animate a size. The segmented indicator and the pricing-toggle highlight take their new width or height at once and play the change with `scale` from their start edge (`moveIndicator` in core, a FLIP move), so only `translate` and `scale` animate; at rest the scale is 1 and they look as before. The upload progress fill slides by `translate` like `i-progress`, mirrored right to left. Blade views follow (`ispa-tech/element-blade`).
- Updated dependencies [56314ec]
- Updated dependencies [111005e]
- Updated dependencies [75eb92c]
- Updated dependencies [f972add]
- Updated dependencies [a7841d7]
- Updated dependencies [43e4593]
- Updated dependencies [13bc28e]
- Updated dependencies [f972add]
- Updated dependencies [7cb51a5]
- Updated dependencies [9335c54]
  - @ispa-tech/element-core@2026.13.0

## 2026.12.0

### Minor Changes

- 1c3569f: Every element component that has a contract and a Vue adapter now has a Blade component (`<x-ispa::name>`), except `chart`. The Alpine plugin gains the behaviour they need: `ispaInputNumber`, `ispaSlider`, `ispaSelect`, `ispaAutoComplete`, `ispaTabs`, `ispaCollapse`, `ispaDropdown`, `ispaMenu`, `ispaPopover` (tooltip and popover), `ispaPopconfirm`, `ispaDialog` (modal and drawer), `ispaTable`, `ispaTree`, `ispaDatePicker`, `ispaTimePicker`, `ispaCascader` and `ispaUpload`, the directive `x-ispa-confirm`, and the magics `$ispaConfirm` and `$ispaNotify`. Put `<x-ispa::strings />` once in the layout so the texts that JavaScript builds (confirm buttons, notification dismiss, tree load error, upload progress) follow the page language; the plugin also reads a `data-ispa-strings` attribute on `<html>`. The Blade package ships in the same release (`ispa-tech/element-blade`, split from `packages/blade`).
- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [c66eb62]
- Updated dependencies [d06d10a]
- Updated dependencies [651b04c]
- Updated dependencies [8509840]
- Updated dependencies [b0fced6]
- Updated dependencies [30d454a]
- Updated dependencies [c749665]
- Updated dependencies [d6fe1b3]
- Updated dependencies [9f26842]
- Updated dependencies [31c144b]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0

## 2.0.0-next.5

### Patch Changes

- Updated dependencies [a69d48f]
- Updated dependencies [46db6b3]
- Updated dependencies [fb8cbfc]
- Updated dependencies [8509840]
  - @ispa-tech/element-core@2.0.0-next.6

## 2.0.0-next.4

### Patch Changes

- Updated dependencies [b0fced6]
- Updated dependencies [31c144b]
  - @ispa-tech/element-core@2.0.0-next.5

## 2.0.0-next.3

### Patch Changes

- Updated dependencies [d06d10a]
  - @ispa-tech/element-core@2.0.0-next.4

## 2.0.0-next.2

### Patch Changes

- Updated dependencies [9f26842]
  - @ispa-tech/element-core@2.0.0-next.3

## 2.0.0-next.1

### Minor Changes

- c66eb62: First release of `@ispa-tech/element-alpine`: an Alpine.js 3 plugin with the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`, `ispaAlert` and `ispaToast`, the magic `$ispaToast`, and `dist/element-alpine.iife.js` for sites that load Alpine as a static script. The core package now exports `STATUS_ICONS` and `CLOSE_ICON`, so every adapter draws the same icons.
- 7868b20: Add `pricing-toggle`, the first expressive component (ported from Lucian UX/UI Prompt #056, MIT): the contract, `i-pricing-toggle` for Vue, and the `ispaPricingToggle` data component for Alpine and the Blade component.

### Patch Changes

- Updated dependencies [c66eb62]
- Updated dependencies [651b04c]
- Updated dependencies [c749665]
- Updated dependencies [0521547]
  - @ispa-tech/element-core@2.0.0-next.2
