import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TimeRangePickerExample extends StatefulWidget {
  const TimeRangePickerExample({super.key});

  @override
  State<TimeRangePickerExample> createState() => _TimeRangePickerExampleState();
}

class _TimeRangePickerExampleState extends State<TimeRangePickerExample> {
  ITimeRange? _lunch = const ITimeRange(ITime(12, 0), ITime(13, 0));

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Lunch break',
    help: 'The shop is closed during this time.',
    child: ITimeRangePicker(format: 'HH:mm', minuteStep: 15, value: _lunch, onChanged: (value) => setState(() => _lunch = value)),
  );
}
