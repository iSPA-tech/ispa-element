import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class DatePickerExample extends StatefulWidget {
  const DatePickerExample({super.key});

  @override
  State<DatePickerExample> createState() => _DatePickerExampleState();
}

class _DatePickerExampleState extends State<DatePickerExample> {
  DateTime? _delivery = DateTime(2026, 12, 18);

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Delivery date',
    help: 'We do not deliver on Sundays.',
    child: IDatePicker(
      value: _delivery,
      onChanged: (value) => setState(() => _delivery = value),
      disabledDate: (date) => date.weekday == DateTime.sunday,
    ),
  );
}
