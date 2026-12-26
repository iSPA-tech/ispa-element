import 'package:flutter/widgets.dart';
import 'package:ispa_element/ispa_element.dart';

const _options = [
  ICheckboxOption(value: 'email', label: 'Email'),
  ICheckboxOption(value: 'sms', label: 'Text message'),
  ICheckboxOption(value: 'phone', label: 'Phone call'),
];

class CheckboxGroupExample extends StatefulWidget {
  const CheckboxGroupExample({super.key});

  @override
  State<CheckboxGroupExample> createState() => _CheckboxGroupExampleState();
}

class _CheckboxGroupExampleState extends State<CheckboxGroupExample> {
  List<String> _channels = const ['email'];

  @override
  Widget build(BuildContext context) => ICheckboxGroup<String>(
    label: 'Send order updates by',
    options: _options,
    value: _channels,
    onChanged: (value) => setState(() => _channels = value),
  );
}
