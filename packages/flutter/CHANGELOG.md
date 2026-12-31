# Changelog

## Unreleased

- `IInputNumber` reads a decimal comma, the only mark on the decimal keypad of a Vietnamese phone: `12,5` is 12.5. It was dropped before, and the old value came back. With a `parser` of your own nothing changes.
- `IPopconfirm` stays open when the future of `onConfirm` fails, as on the web, so that the person can try again. It closed before, which looked like success. It no longer stays busy for ever when another dialog lies on top as the work ends.
- `IPopconfirm` with `danger` starts with the focus on Cancel, also after a failure: the Enter key of a keyboard does not delete.
- `IModal` with `onOk`: while its future runs, or while `confirmLoading` is true, Cancel, the close button, the dark area and the back gesture do nothing. Before, `IModal.show` answered null (cancelled) although the work could still succeed. The page can close it with `Navigator.pop`.
- `IDatePicker` and `IRangePicker`: a preset that `min`, `max` or `disabledDate` blocks is disabled.
- `IDatePicker` and `IRangePicker`: a value in UTC gives an answer in UTC, with the day and the time that were shown. Before, the answer was a local date with the same clock time, which `toUtc()` moved by the offset. The text in the field is the same as before; pass `value.toLocal()` to show the time of the person.
- `ITimePicker` and `IDatePicker`: a time wheel that still turns no longer overwrites Now.
- `IEditableText` that gets another `value` while it is edited or saved ends the edit: the text is not saved to the new record, and the late answer for the old one is dropped. This is also so when the app gives a changed form of the saved text, such as `ANNE` for `Anne`, before the future of `onSave` ends: the field shows it, and `onChanged` is not called. Give each record its own `key`.

## 2026.12.27

No change since 2026.12.26.

## 2026.12.26

No change since 2026.12.25.

## 2026.12.25

- `ITree` and `IChipGroup.multiple` keep a checked key or a value whose node or option is not loaded yet, first in the list. Before, checking anything else took it away. A key that no longer exists stays as well: drop it yourself when everything is loaded.

## 2026.12.24

- `IPagination` takes `keepOnResize`: after a new page size `IPaginationKeep.page` keeps the number of the page, which is the default as before, and `IPaginationKeep.item` keeps the first item on screen.
- `parseDate` reads month names (`MMMM`, `MMM`) in the locale it is given, and returns null for a text that two dates fit, such as `111 2026` in the format `DM YYYY`.

## 2026.12.23

- A stat tile draws the currency sign on the side the locale writes it, and a negative amount has its minus sign before the currency: `-$1,234`.

## 2026.12.22

No change since 2026.12.21.

## 2026.12.21

No change since 2026.12.20.

## 2026.12.20

- `IList` and `IListItem`: rows for settings, choices and records. A row has a mark, a title, a description and something at the end, and is one button as a whole.
- `ICard` can be pressed with `onPressed`, and takes a `padding` and a `color`.
- A sheet from the bottom closes when its list is dragged down from the top, not only from its handle.
- `ISegmented` fills the width with `block`, and its options take an `icon`.
- `showIspaDatePicker` and `showIspaTimePicker` open the calendar and the wheels from any button or row.
- `ITabs` and `ISegmented` fade at a side while options are hidden there.
- `ILightbox`: a screen reader moves to the next and the previous picture with actions of the picture, also on a phone.
- `ISpin` over content: the tip stands on a surface of its own and can be read.
- `IRatingSummary` says "1 star" and "1 review" in English.
- `IspaThemeData.textScale` makes the texts of all components larger or smaller, and `IspaTheme.textScalerOf` gives a component of your own the same size.
- The scrolling row of `IChipGroup` (`wrap: false`) brings the chosen value into view, and `clipBehavior` lets it go on to the edge of the screen.
- `ITimePicker` and the other time wheels: turning two wheels at once no longer sets one of them back.
- `IModal.confirm` with `danger`: the keyboard focus starts on Cancel, as the contract says, so Enter no longer deletes.
- `ISegmented`: the chosen option stays readable on a dark theme with light edges.
- `IInput` and `ITextarea`: a placeholder that repeats the name of the field is not read a second time.
- `IToast`: the same message shown again under the same key is read again.
- `IRadio`, `IRadioGroup`, `ISegmented`, `IChipGroup` and `IListItem`: VoiceOver says which option is chosen.

## 2026.12.19

No change since 2026.12.18.

## 2026.12.18

No change since 2026.12.17.

## 2026.12.17

- The theme tokens follow the web tokens of this release: the shared control heights and the mark, track and layer tokens.
- `splitStatUnit` also says whether the unit stands before the figure (`before`), and takes `$` and `€` after the figure and a minus sign before a leading unit, as the web core does.

## 2026.12.16

No change since 2026.12.15.

## 2026.12.15

No change since 2026.12.14.

## 2026.12.14

- `IQrCode` makes its code itself, so the package no longer depends on `qr`. It can be installed beside packages that ask for any version of `qr`.

## 2026.12.13

The first release: over 60 components of iSPA Element as Flutter widgets, a light and a dark theme, texts in English and Vietnamese, and an example app with every component.
