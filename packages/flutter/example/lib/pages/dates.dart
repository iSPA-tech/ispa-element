import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

import '../gallery.dart';

final datesEntries = <GalleryEntry>[
  GalleryEntry(
    'Date picker',
    (context) => Holds<DateTime?>(
      DateTime(2026, 12, 18),
      (context, value, onChanged) => IFormItem(
        label: 'Delivery date',
        help: 'We do not deliver on Sundays.',
        child: IDatePicker(value: value, onChanged: onChanged, disabledDate: (date) => date.weekday == DateTime.sunday),
      ),
    ),
  ),
  GalleryEntry(
    'Date and time, and a month',
    (context) => Column(
      spacing: 12,
      children: [
        Holds<DateTime?>(
          null,
          (context, value, onChanged) => IDatePicker(
            label: 'Appointment',
            placeholder: 'Choose an appointment',
            showTime: true,
            format: 'DD/MM/YYYY HH:mm',
            timeFormat: 'HH:mm',
            minuteStep: 15,
            value: value,
            onChanged: onChanged,
          ),
        ),
        Holds<DateTime?>(
          DateTime(2026, 11),
          (context, value, onChanged) => IDatePicker(label: 'Report month', picker: IspaPicker.month, value: value, onChanged: onChanged),
        ),
      ],
    ),
  ),
  GalleryEntry(
    'Time picker',
    (context) => Holds<ITime?>(
      const ITime(9, 30),
      (context, value, onChanged) => IFormItem(
        label: 'Opening time',
        child: ITimePicker(format: 'HH:mm', minuteStep: 5, value: value, onChanged: onChanged),
      ),
    ),
  ),
  GalleryEntry(
    'The calendar and the wheels from a row',
    (context) => Holds<(DateTime, ITime)>(
      (DateTime(2026, 12, 18), const ITime(6, 0)),
      (context, value, onChanged) => IList(
        title: 'Reminder',
        children: [
          IListItem(
            title: 'Day',
            description: '${value.$1.day}/${value.$1.month}/${value.$1.year}',
            onPressed: () async {
              final day = await showIspaDatePicker(context, value: value.$1, title: 'Day');
              if (day != null) onChanged((day, value.$2));
            },
          ),
          IListItem(
            title: 'Time',
            description: '${value.$2.hour}:${'${value.$2.minute}'.padLeft(2, '0')}',
            onPressed: () async {
              final time = await showIspaTimePicker(context, value: value.$2, title: 'Time');
              if (time != null) onChanged((value.$1, time));
            },
          ),
        ],
      ),
    ),
  ),
  GalleryEntry(
    'Range picker',
    (context) => Holds<IDateRange?>(
      IDateRange(DateTime(2026, 12, 7), DateTime(2026, 12, 20)),
      (context, value, onChanged) => IFormItem(
        label: 'Sale period',
        child: IRangePicker(
          value: value,
          onChanged: onChanged,
          presets: [
            (label: 'First week of December', value: IDateRange(DateTime(2026, 12, 1), DateTime(2026, 12, 7))),
            (label: 'Holidays', value: IDateRange(DateTime(2026, 12, 24), DateTime(2027, 1, 3))),
          ],
        ),
      ),
    ),
  ),
  GalleryEntry(
    'Time range picker',
    (context) => Holds<ITimeRange?>(
      null,
      (context, value, onChanged) => IFormItem(
        label: 'Lunch break',
        error: value == null ? 'Choose when the shop is closed for lunch.' : null,
        child: ITimeRangePicker(format: 'HH:mm', minuteStep: 15, value: value, onChanged: onChanged),
      ),
    ),
  ),
  GalleryEntry('Disabled', (context) => IDatePicker(label: 'Invoice date', value: DateTime(2026, 12, 1), onChanged: null)),
];
