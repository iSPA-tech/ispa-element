import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

final _presets = [
  (label: 'First week of December', value: IDateRange(DateTime(2026, 12, 1), DateTime(2026, 12, 7))),
  (label: 'Holidays', value: IDateRange(DateTime(2026, 12, 24), DateTime(2027, 1, 3))),
];

class RangePickerExample extends StatefulWidget {
  const RangePickerExample({super.key});

  @override
  State<RangePickerExample> createState() => _RangePickerExampleState();
}

class _RangePickerExampleState extends State<RangePickerExample> {
  IDateRange? _sale = IDateRange(DateTime(2026, 12, 7), DateTime(2026, 12, 20));

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Sale period',
    child: IRangePicker(value: _sale, presets: _presets, onChanged: (value) => setState(() => _sale = value)),
  );
}
