import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

class TimePickerExample extends StatefulWidget {
  const TimePickerExample({super.key});

  @override
  State<TimePickerExample> createState() => _TimePickerExampleState();
}

class _TimePickerExampleState extends State<TimePickerExample> {
  ITime? _opens = const ITime(9, 30);

  @override
  Widget build(BuildContext context) => IFormItem(
    label: 'Opening time',
    child: ITimePicker(format: 'HH:mm', minuteStep: 5, value: _opens, onChanged: (value) => setState(() => _opens = value)),
  );
}
