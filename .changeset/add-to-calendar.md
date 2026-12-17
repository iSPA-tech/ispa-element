---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
---

New `i-add-to-calendar` (and `<x-ispa::add-to-calendar>` in `ispa-tech/element-blade`): a button that opens the dropdown menu with links to add one event to Google Calendar, Outlook.com or any calendar app through an `.ics` file. A start with an offset or `Z` becomes UTC, a start with no offset stays floating local time, and a date alone is an all-day event with the next day as its exclusive end. `repeat` and `until` add the recurrence rule; Outlook.com has no repeating link, so its item is left out then. The `.ics` follows RFC 5545 (CRLF, folding at 75 octets without splitting a UTF-8 character, escaped text, a stable `UID` and a `DTSTAMP` equal to the start), and is offered as a `data:` link with the `download` attribute. No request is made to a calendar service until the visitor opens a link. Core gains `calendarEvent`, `googleCalendarUrl`, `outlookCalendarUrl`, `icsText` and `icsDataUrl`; Blade has the same reading in `IspaTech\Element\Blade\Calendar`, so every link is written on the server, and both read the same fixtures (`packages/contracts/fixtures/add-to-calendar.json`) and give byte-identical output.
