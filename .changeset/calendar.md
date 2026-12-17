---
'@ispa-tech/element-contracts': minor
'@ispa-tech/element-core': minor
'@ispa-tech/element-vue': minor
'@ispa-tech/element-alpine': minor
---

New `i-calendar` (and `<x-ispa::calendar>` with `ispaCalendar` in `ispa-tech/element-blade`): a month view of events. The grid always has six rows, so moving to another month never changes its height. A cell shows at most `maxEvents` titles, then "+N more"; below `md` the cells show dots and a list of the days with events sits under the grid, so a phone reads the month with no tap. An event with an `end` shows on every day it covers; on a day, all-day events come first, then by time, then by title. With `selectable` the dates are buttons with one tab stop: arrows move by a day or a week, Home and End go to the start or end of the week, PageUp and PageDown change the month, Enter and Space select. In Blade, previous, next and today are plain links that keep the other query parameters and set `?month=YYYY-MM`, so the month works with no script; `calendar-select` and `calendar-month` are raised as DOM events. Core gains `calendarMonthGrid`, `shiftCalendarMonth`, `eventsByDay`, `eventTime` and `todayKey`; the PHP class `IspaTech\Element\Blade\CalendarMonth` reads the same shared fixture.
